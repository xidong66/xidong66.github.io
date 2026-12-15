#!/usr/bin/env python
"""Check published pages and local assets using Python's standard library."""

from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import json
import re
from urllib.parse import unquote, urlsplit
from build_travel_atlas import globe_html

ROOT = Path(__file__).resolve().parents[1]
VOID_TAGS = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
             'link', 'meta', 'param', 'source', 'track', 'wbr'}


class HomepageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack = []
        self.ids = set()
        self.counts = Counter()
        self.references = []
        self.stylesheets = []
        self.errors = []
        self.citation_count = 0
        self.translation_keys = []
        self.actions = set()
        self.viewpoints = set()
        self.studio_preview = None

    def handle_decl(self, declaration):
        if declaration.lower() == 'doctype html':
            self.counts['doctype'] += 1

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        self.translation_keys.extend(attrs[key] for key in ('data-i18n', 'data-i18n-placeholder', 'data-i18n-aria-label') if key in attrs)
        if tag == 'button':
            if attrs.get('data-action'):
                self.actions.add(attrs['data-action'])
            if attrs.get('data-viewpoint'):
                self.viewpoints.add(attrs['data-viewpoint'])
        self.counts[tag] += 1
        if tag == 'section' and 'section' in self.stack:
            self.errors.append('Homepage sections must be siblings')
        if tag not in VOID_TAGS:
            self.stack.append(tag)
        if attrs.get('id'):
            if attrs['id'] in self.ids:
                self.errors.append(f'Duplicate id: {attrs["id"]}')
            self.ids.add(attrs['id'])
        if tag == 'img' and 'alt' not in attrs:
            self.errors.append(f'Missing image alt text: {attrs.get("src")}')
        if tag == 'img' and 'fallback-desk' in (attrs.get('class') or '').split():
            self.studio_preview = attrs.get('src')
        if attrs.get('target') == '_blank' and 'noopener' not in attrs.get('rel', '').split():
            self.errors.append('New-window link is missing rel="noopener"')
        for key in ('href', 'src'):
            if key in attrs:
                value = attrs[key].strip()
                if not value or value.lower().startswith('javascript:'):
                    self.errors.append(f'Empty or JavaScript {key} on <{tag}>')
                else:
                    self.references.append(value)
        if tag == 'link' and attrs.get('rel') == 'stylesheet':
            self.stylesheets.append(attrs.get('href', ''))
        if 'data-citation' in attrs:
            self.citation_count += 1
            if not attrs.get('href', '').endswith('.bib'):
                self.errors.append('BibTeX link must point to a .bib file')

    def handle_startendtag(self, tag, attributes):
        self.handle_starttag(tag, attributes)
        if tag not in VOID_TAGS:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if not self.stack or self.stack[-1] != tag:
            self.errors.append(f'Unexpected closing </{tag}> at line {self.getpos()[0]}')
        else:
            self.stack.pop()


def check_reference(reference, base, errors, homepage_ids=None):
    parsed = urlsplit(reference)
    if parsed.scheme or parsed.netloc:
        return
    path = unquote(parsed.path)
    target = (ROOT / path.lstrip('/') if path.startswith('/') else base / path).resolve()
    if not target.is_relative_to(ROOT):
        errors.append(f'Asset path leaves project: {reference}')
    elif path and not target.exists():
        errors.append(f'Missing local asset: {reference}')
    if not path and parsed.fragment and homepage_ids is not None:
        if unquote(parsed.fragment) not in homepage_ids:
            errors.append(f'Missing anchor: {reference}')


def main():
    errors = []
    summaries = []
    catalog = ROOT / 'js/preferences.js'
    translation_keys = set(re.findall(r"'([\w.-]+)'\s*:\s*\[", catalog.read_text(encoding='utf-8'))) if catalog.exists() else set()
    for relative in ('index.html', 'studio/index.html', 'studio/globe/index.html', 'planner/index.html'):
        page = ROOT / relative
        if not page.is_file():
            errors.append(f'Missing page: {relative}')
            continue
        parser = HomepageParser()
        parser.feed(page.read_text(encoding='utf-8'))
        parser.close()
        if parser.stack:
            parser.errors.append(f'Unclosed tags: {parser.stack}')
        for tag in ('doctype', 'html', 'head', 'body', 'main', 'title'):
            if parser.counts[tag] != 1:
                parser.errors.append(f'Expected one {tag}, found {parser.counts[tag]}')
        for reference in parser.references:
            check_reference(reference, page.parent, parser.errors, parser.ids)
        if relative.startswith('studio/'):
            # Object buttons also provide access when the 3D scene cannot load.
            actions = {'library', 'spatial', 'pathology', 'projects', 'ehr', 'atlas',
                       'archive', 'notes', 'keyboard', 'board', 'letter'}
            views = {'room', 'shelves', 'desk', 'cabinet', 'bay'}
            for action in sorted(actions - parser.actions):
                parser.errors.append(f'Missing studio object button: {action}')
            for view in sorted(views - parser.viewpoints):
                parser.errors.append(f'Missing studio camera button: {view}')
            if 'exhibit-dialog' not in parser.ids:
                parser.errors.append('Missing shared exhibit dialog')
            if not parser.studio_preview:
                parser.errors.append('Missing studio fallback image')
            # showHint() constructs these keys at runtime.
            hints = actions | {'bay', 'desk-toggle', 'desk-up', 'desk-down'}
            parser.translation_keys.extend(f'hint.{action}' for action in sorted(hints))
        for key in parser.translation_keys:
            if key not in translation_keys:
                parser.errors.append(f'Missing translation: {key}')
        # Only validate stylesheets loaded by these pages, not archived exports.
        for stylesheet in parser.stylesheets:
            parsed = urlsplit(stylesheet)
            if parsed.scheme or parsed.netloc:
                continue
            path = (page.parent / unquote(parsed.path)).resolve()
            if path.is_file():
                for url in re.findall(r'url\(\s*[\'"]?([^\)\'"\s]+)', path.read_text(encoding='utf-8')):
                    check_reference(url, path.parent, parser.errors)
        errors.extend(f'{relative}: {error}' for error in parser.errors)
        summaries.append(f'{relative}: {len(parser.references)} references, {parser.citation_count} citations')
    for module in (
        'js/home-bug.js', 'js/studio.js', 'js/studio-scene.js', 'js/studio-room.js',
        'js/studio-furniture.js', 'js/studio-sky.js', 'js/studio-section.js',
        'js/studio-exhibits.js', 'js/studio-animation.js', 'js/studio-entrance.js',
        'js/studio-letter.js', 'js/travel-data.js', 'js/travel-globe.js',
        'js/vendor/three/three.module.js', 'js/vendor/three/three.core.js',
        'js/planner.js', 'js/planner-config.js', 'js/planner-model.mjs',
        'js/planner-auth.mjs', 'js/planner-days.mjs', 'js/planner-anniversaries.mjs',
        'js/planner-ledger.mjs', 'js/planner-ledger-model.mjs',
        'js/planner-habits.mjs', 'js/planner-habits-model.mjs',
        'js/planner-weight.mjs', 'js/planner-weight-model.mjs',
        'js/planner-bp.mjs', 'js/planner-bp-model.mjs',
        'js/planner-projects.mjs', 'js/planner-projects-model.mjs',
    ):
        path = ROOT / module
        if not path.is_file():
            errors.append(f'Missing module: {module}')
            continue
        text = path.read_text(encoding='utf-8')
        imports = re.findall(r'(?:from\s*|import\s*\()\s*[\'"](\.[^\'"]+)', text)
        for reference in imports:
            check_reference(reference, path.parent, errors)
    check_reference('js/vendor/three/LICENSE', ROOT, errors)
    try:
        atlas_page = (ROOT / 'studio/globe/index.html').read_text(encoding='utf-8')
        if atlas_page != globe_html((ROOT / 'studio/index.html').read_text(encoding='utf-8')):
            errors.append('Direct atlas entry is stale: run python tools/build_travel_atlas.py')
        places = json.loads((ROOT / 'js/travel-data.js').read_text(encoding='utf-8').split('export const travelPlaces = ', 1)[1].rstrip(';\n'))
        if len({place['id'] for place in places}) != len(places):
            errors.append('Travel atlas has duplicate place IDs')
        indexed = []
        for place in places:
            if not (-90 <= place['lat'] <= 90 and -180 <= place['lon'] <= 180):
                errors.append(f'Invalid travel coordinates: {place["id"]}')
            if len(place['names']) != 2 or len(place['countries']) != 2:
                errors.append(f'Missing bilingual travel label: {place["id"]}')
            for photo in place['photos']:
                check_reference(photo['path'], ROOT, errors)
                indexed.append(photo['path'])
        originals = {p.relative_to(ROOT).as_posix() for p in (ROOT / 'travel').glob('*/*.jpg')}
        if set(indexed) != originals or len(indexed) != len(originals):
            errors.append('Travel photo index is stale or duplicated: run python tools/build_travel_atlas.py')
        summaries.append(f'travel: {len(places)} places, {len(indexed)} photographs')
    except (OSError, ValueError, KeyError, IndexError, TypeError) as error:
        errors.append(f'Travel atlas cannot be checked: {error}')
    try:
        data = json.loads((ROOT / 'assets/studio/countries.geojson').read_text(encoding='utf-8'))
        if data.get('type') != 'FeatureCollection' or not data.get('features'):
            errors.append('Globe map must be a nonempty GeoJSON FeatureCollection')
        elif any(feature.get('geometry', {}).get('type') not in ('Polygon', 'MultiPolygon')
                 or not feature.get('geometry', {}).get('coordinates') for feature in data['features']):
            errors.append('Globe map has unsupported or empty geometry')
    except (OSError, ValueError) as error:
        errors.append(f'Globe map cannot be read: {error}')
    for bib in (ROOT / 'assets' / 'bibtex').glob('*.bib'):
        text = bib.read_text(encoding='utf-8')
        if not re.match(r'@\w+\{[^,]+,', text) or text.count('{') != text.count('}'):
            errors.append(f'Malformed BibTeX: {bib.name}')
    if errors:
        for error in errors:
            print(f'ERROR: {error}')
        return 1
    print('Site checks passed: ' + '; '.join(summaries) + '.')
    print('External URLs and archived note exports are not checked.')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
