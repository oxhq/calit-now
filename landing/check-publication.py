"""Test legal rendering without production contact data. Run from the repository root."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, main

from build import build

EXAMPLE = """CALIT_LEGAL_PUBLISHED=true
CALIT_LEGAL_OPERATOR="Calit & <Example>"
CALIT_LEGAL_ADDRESS="Test Street, 1"
CALIT_LEGAL_EFFECTIVE_DATE=2026-11-28
CALIT_LEGAL_CONTACT_EMAIL=contact@example.invalid
"""


class Publication(TestCase):
    def test_render(self):
        with TemporaryDirectory() as path:
            config, site = Path(path) / "legal.txt", Path(path) / "site"
            config.write_text(EXAMPLE, encoding="utf-8")
            build(config, site)
            for name in ["index.html", "404.html", "assets/legal.css", "assets/landing.js"]:
                self.assertTrue((site / name).is_file())
            self.assertFalse((site / config.name).exists())
            for slug in ["privacy", "terms"]:
                html = (site / (slug + ".html")).read_text(encoding="utf-8")
                self.assertIn("Calit &amp; &lt;Example&gt;", html)
                self.assertIn("mailto:contact@example.invalid", html)
                self.assertIn(f'href="https://calit.now/{slug}"', html)
                self.assertIn('datetime="2026-11-28"', html)
                self.assertNotIn("CALITLEGAL", html)

    def test_invalid_config_never_builds_a_partial_site(self):
        for old, new in [("=true", "=false"), ("11-28", "02-31"), ("contact@", "invalid"),
                         ("Test Street, 1", ""), ("CALIT_LEGAL_OPERATOR", "SECRET")]:
            with TemporaryDirectory() as path:
                config, site = Path(path) / "legal.txt", Path(path) / "site"
                config.write_text(EXAMPLE.replace(old, new), encoding="utf-8")
                with self.assertRaises((ValueError, KeyError)):
                    build(config, site)
                self.assertFalse(site.exists())


if __name__ == "__main__":
    main()
