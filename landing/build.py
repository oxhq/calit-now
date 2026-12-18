"""Build a complete Direct Upload site, keeping the configured legal details out of Git."""
import argparse
from datetime import date
from html import escape
from pathlib import Path
import re
import shutil
import subprocess
from string import Template

from markdown_it import MarkdownIt

ROOT = Path(__file__).resolve().parent
PAGES = {"privacy": "Privacy Policy", "terms": "Terms of Service"}


def configuration(path):
    values = {}
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        key, sep, value = line.partition("=")
        if not sep or key in values or not key.startswith("CALIT_LEGAL_"):
            raise ValueError("Use a separate legal-only configuration file")
        value = value.strip()
        if value[:1] in ("'", '"') and value.endswith(value[0]):
            value = value[1:-1]
        if not value or any(ord(ch) < 32 for ch in value) or "[[" in value or "CALITLEGAL" in value:
            raise ValueError("Invalid legal field")
        values[key] = value
    if values.get("CALIT_LEGAL_PUBLISHED") != "true":
        raise ValueError("Publication must be enabled for the reviewed copy")
    effective = values["CALIT_LEGAL_EFFECTIVE_DATE"]
    if date.fromisoformat(effective).isoformat() != effective:
        raise ValueError("Use an ISO effective date")
    contact = values["CALIT_LEGAL_CONTACT_EMAIL"]
    if not re.fullmatch(r"[A-Za-z0-9_.+-]+@[a-zA-Z0-9.-]+\.[A-Za-z]{2,}", contact):
        raise ValueError("Invalid contact email")
    return effective, {
        "CALITLEGALOPERATOR": escape(values["CALIT_LEGAL_OPERATOR"]),
        "CALITLEGALADDRESS": escape(values["CALIT_LEGAL_ADDRESS"]),
        "CALITLEGALCONTACT": (
            '<!--email_off--><a href="mailto:' + contact + '">' + contact + '</a><!--/email_off-->'
        ),
    }


def build(config, out):
    if out.is_relative_to(ROOT.parent) or config.is_relative_to(ROOT.parent):
        raise ValueError("Keep both the config and generated site outside the repository")
    effective, substitutions = configuration(config)
    source = ROOT / "public"
    layout = Template((ROOT / "legal" / "page.html").read_text(encoding="utf-8"))
    md = MarkdownIt("commonmark", {"html": False})
    pages = {}
    for slug, title in PAGES.items():
        markdown = (ROOT / "legal" / (slug + ".md")).read_text(encoding="utf-8")
        content = md.render(markdown)
        for token, value in substitutions.items():
            if token not in content:
                raise ValueError("Missing legal placeholder in " + slug)
            content = content.replace(token, value)
        if "CALITLEGAL" in content:
            raise ValueError("Unresolved legal placeholder")
        content = re.sub(r"<h2>([^<]+)</h2>", lambda m: '<h2 id="' +
                         re.sub(r"[^a-z0-9]+", "-", m[1].lower()).strip("-") + '">' + m[1] + '</h2>', content)
        pages[slug] = layout.substitute(title=title, slug=slug, body=content, date=effective,
                                       display_date=date.fromisoformat(effective).strftime("%B %d, %Y")).replace(
            f'<a href="/{slug}">', f'<a href="/{slug}" aria-current="page">'
        )
    # Explicitly omit previews, temporary files, credentials and other untracked input.
    files = subprocess.check_output(["git", "ls-files", "-z", "--", "."], cwd=source).decode().split("\0")
    out.mkdir(parents=True, exist_ok=False)
    for filename in filter(None, files):
        src = source / filename
        if src.is_symlink() or not src.resolve().is_relative_to(source):
            raise ValueError("Refusing non-site input")
        dest = out / filename
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dest)
    for slug, page in pages.items():
        (out / (slug + ".html")).write_text(page, encoding="utf-8")
    print("Built landing, privacy and terms")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path)
    args = parser.parse_args()
    build(args.config.resolve(), args.out.resolve())
