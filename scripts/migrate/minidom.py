"""Tiny HTML tree used only by the migration scripts."""
import re
from html.parser import HTMLParser

VOID = {'img', 'br', 'meta', 'link', 'input', 'hr'}


class Node:
    def __init__(self, tag, attrs=(), parent=None):
        self.tag, self.attrs, self.parent, self.children = tag, dict(attrs), parent, []

    def classes(self):
        return (self.attrs.get('class') or '').split()

    def find_all(self, tag=None, cls=None):
        for c in self.children:
            if isinstance(c, Node):
                if (tag is None or c.tag == tag) and (cls is None or cls in c.classes()):
                    yield c
                yield from c.find_all(tag, cls)

    def find(self, tag=None, cls=None):
        return next(self.find_all(tag, cls), None)

    def texts(self):
        """Non-empty text nodes, whitespace collapsed, in document order."""
        for c in self.children:
            if isinstance(c, Node):
                if c.tag not in ('script', 'style', 'svg'):
                    yield from c.texts()
            elif norm(c):
                yield norm(c)

    def text(self):
        return ' '.join(self.texts())


def norm(s):
    return re.sub(r'\s+', ' ', s).strip()


class _Builder(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = self.cur = Node('root')

    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs, self.cur)
        self.cur.children.append(n)
        if tag not in VOID:
            self.cur = n

    def handle_startendtag(self, tag, attrs):
        self.cur.children.append(Node(tag, attrs, self.cur))

    def handle_endtag(self, tag):
        n = self.cur
        while n.parent and n.tag != tag:
            n = n.parent
        if n.parent:
            self.cur = n.parent

    def handle_data(self, data):
        kids = self.cur.children
        if kids and isinstance(kids[-1], str):
            kids[-1] += data
        else:
            kids.append(data)


def parse(path):
    b = _Builder()
    b.feed(open(path, encoding='utf-8').read())
    b.close()
    return b.root
