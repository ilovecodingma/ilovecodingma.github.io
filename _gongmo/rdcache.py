"""빌드 중에 만든 쪽을 여러 검사가 되풀이해 읽을 때 디스크를 다시 읽지 않게 한다(2026-12-31, 검사 다섯 번에 5분 넘게 걸렸다).
파일 수정 시각과 크기가 같을 때만 기억한 글을 돌려주므로, 다른 곳에서 고친 파일은 새로 읽는다."""
import os
_C = {}


def _k(f):
    return os.path.normcase(os.path.abspath(f))


def put(f, text):
    try:
        s = os.stat(f); _C[_k(f)] = (s.st_mtime_ns, s.st_size, text)
    except OSError:
        pass


def read(f, errors='strict'):
    s = os.stat(f); k = _k(f); c = _C.get(k)
    if c and c[0] == s.st_mtime_ns and c[1] == s.st_size:
        return c[2]
    with open(f, encoding='utf-8', errors=errors) as h:
        t = h.read()
    _C[k] = (s.st_mtime_ns, s.st_size, t)
    return t


def write(f, text):
    with open(f, 'w', encoding='utf-8', newline='\n') as h:
        h.write(text)
    put(f, text)
