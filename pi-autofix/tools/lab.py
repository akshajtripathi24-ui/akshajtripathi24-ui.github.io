"""For the "test strength lab": which test catches which planted bug, using server.py's own mutation code.

    python3 lab.py /home/user/pi-autofix lab.json
"""
import json, os, sys

REPO, OUT = sys.argv[1], sys.argv[2]
sys.path.insert(0, REPO)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import server as S          # noqa: E402
from scenarios import ROMAN_2, PW_2, TODO_2   # noqa: E402

S.check_sandbox()
assert S.sandbox["user"] and S.sandbox["network_blocked"]

PROGRAMS = [
    ("roman", "Roman numerals", "roman_to_int", ROMAN_2, "TestRoman", "", [
        ("test_simple", 'self.assertEqual(roman_to_int("III"), 3)', True),
        ("test_subtract", 'self.assertEqual(roman_to_int("IV"), 4)', True),
        ("test_big", 'self.assertEqual(roman_to_int("MCMXCIV"), 1994)', True),
        ("test_empty", 'with self.assertRaises(ValueError):\n    roman_to_int("")', True),
        ("test_nine", 'self.assertEqual(roman_to_int("IX"), 9)', False),
        ("test_every_letter", 'self.assertEqual(roman_to_int("MDCLXVI"), 1666)', False),
        ("test_lowercase_and_spaces", 'self.assertEqual(roman_to_int(" xiv "), 14)', False),
        ("test_not_a_numeral", 'with self.assertRaises(ValueError):\n    roman_to_int("XIZ")', False),
        ("test_not_text", 'with self.assertRaises(ValueError):\n    roman_to_int(14)', False),
    ]),
    ("password", "Password checker", "check_password", PW_2, "TestPassword", "", [
        ("test_too_short", 'self.assertIn("Use at least 8 characters", check_password("Ab1!"))', True),
        ("test_no_number", 'self.assertIn("Add a number", check_password("Sunny!Days"))', True),
        ("test_no_uppercase", 'self.assertIn("Add an uppercase letter", check_password("sunny!day42"))', True),
        ("test_not_text", 'with self.assertRaises(TypeError):\n    check_password(12345678)', True),
        ("test_strong", 'self.assertEqual(check_password("Sunny!Day42"), [])', False),
        ("test_is_strong", 'self.assertTrue(is_strong("Sunny!Day42"))\nself.assertFalse(is_strong("hello"))', False),
        ("test_exactly_8", 'self.assertEqual(check_password("Sunny!D4"), [])', False),
        ("test_7_is_too_short", 'self.assertIn("Use at least 8 characters", check_password("Sun!D42"))', False),
        ("test_no_symbol", 'self.assertEqual(check_password("SunnyDay42"), ["Add a symbol, like ! or ?"])', False),
    ]),
    ("todo", "To-do list", "TodoList", TODO_2, "TestTodo", "def setUp(self):\n    self.todo = TodoList()\n", [
        ("test_add", 'self.assertEqual(self.todo.add("Milk"), 0)\nself.assertEqual(self.todo.add("Eggs"), 1)', True),
        ("test_list", 'self.todo.add("Milk")\nself.assertEqual(self.todo.list(), [("Milk", False)])', True),
        ("test_complete", 'self.todo.add("Milk")\nself.todo.complete(0)\nself.assertEqual(self.todo.list(), [("Milk", True)])', True),
        ("test_blank_task", 'with self.assertRaises(ValueError):\n    self.todo.add("   ")', True),
        ("test_remove_too_big", 'self.todo.add("Milk")\nwith self.assertRaises(IndexError):\n    self.todo.remove(1)', True),
        ("test_negative_index", 'self.todo.add("Milk")\nwith self.assertRaises(IndexError):\n    self.todo.complete(-1)', False),
        ("test_index_0_works", 'self.todo.add("Milk")\nself.todo.remove(0)\nself.assertEqual(self.todo.list(), [])', False),
        ("test_not_text", 'with self.assertRaises(ValueError):\n    self.todo.add(42)', False),
        ("test_error_message", 'self.todo.add("Milk")\nwith self.assertRaisesRegex(IndexError, "There is no task 1"):\n    self.todo.remove(1)', False),
    ]),
]


def indent(text, n):
    return "\n".join((" " * n + line) if line else "" for line in text.splitlines())


def test_file(cls, setup, tests):
    body = [f"class {cls}(unittest.TestCase):"]
    if setup:
        body.append(indent(setup, 4))
    for name, code, _ in tests:
        body.append(f"    def {name}(self):\n{indent(code, 8)}\n")
    return "import unittest\nfrom solution import *\n\n\n" + "\n".join(body) + '\n\nif __name__ == "__main__":\n    unittest.main()\n'


def per_test(solution, tests_src, names):
    out = S.run_tests(solution, tests_src)["output"]
    res = {n: r for n, mod, r in S.RESULT_LINE.findall(out) if mod == "test_solution"}
    if not res and "_FailedTest" in out:          # the planted bug broke the import: every test notices
        return {n: "ERROR" for n in names}
    assert set(res) == set(names), (names, res, out[-800:])
    return res


lab = []
for pid, title, main, solution, cls, setup, tests in PROGRAMS:
    solution = solution.strip() + "\n"
    names = [t[0] for t in tests]
    src = test_file(cls, setup, tests)
    base = per_test(solution, src, names)
    assert all(r == "ok" for r in base.values()), (pid, base)
    bugs = []
    for code, change in S.make_mutants(solution):
        res = per_test(code, src, names)
        bugs.append(dict(change, caughtBy=[n for n in names if res[n] != "ok"]))
    caught_all = sum(1 for b in bugs if b["caughtBy"])
    start = [t[0] for t in tests if t[2]]
    caught_start = sum(1 for b in bugs if set(b["caughtBy"]) & set(start))
    print(f"{pid:9} {len(bugs)} bugs; AI's tests catch {caught_start}; all tests catch {caught_all}")
    for b in bugs:
        print(f"   line {b['line']:2} {b['kind']:9} {b['before'][:40]!r:44} -> {b['after'][:40]!r:44} {b['caughtBy']}")
    lab.append({"id": pid, "title": title, "main": main, "solution": solution, "setup": setup,
                "tests": [{"name": n, "code": c, "start": s} for n, c, s in tests], "bugs": bugs})

json.dump(lab, open(OUT, "w"), indent=1, ensure_ascii=False)
print("wrote", OUT)
