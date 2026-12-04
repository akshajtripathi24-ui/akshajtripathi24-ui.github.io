"""Pre-written AI answers for the demo. Everything else comes from the real server.py."""

PY = "```python\n{}\n```"


def reply(solution, tests, explanation):
    return (f"### solution.py\n{PY.format(solution.strip())}\n\n"
            f"### test_solution.py\n{PY.format(tests.strip())}\n\n{explanation}")


def examples_reply(tests):
    return f"### test_examples.py\n{PY.format(tests.strip())}"


# ---------------------------------------------------------------- Roman numerals
ROMAN_1 = '''
VALUES = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100, "D": 500, "M": 1000}


def roman_to_int(s):
    """Turn a Roman numeral like "XIV" into a number like 14."""
    if not isinstance(s, str) or not s.strip():
        raise ValueError("Give a Roman numeral, like 'XIV'")
    total = 0
    for c in s.strip().upper():
        if c not in VALUES:
            raise ValueError(f"{c!r} isn't a Roman numeral")
        total += VALUES[c]
    return total


if __name__ == "__main__":
    for numeral in ["III", "IV", "XIV", "MCMXCIV"]:
        print(numeral, "=", roman_to_int(numeral))
'''

ROMAN_2 = '''
VALUES = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100, "D": 500, "M": 1000}


def roman_to_int(s):
    """Turn a Roman numeral like "XIV" into a number like 14."""
    if not isinstance(s, str) or not s.strip():
        raise ValueError("Give a Roman numeral, like 'XIV'")
    s = s.strip().upper()
    total = 0
    for i, c in enumerate(s):
        if c not in VALUES:
            raise ValueError(f"{c!r} isn't a Roman numeral")
        if i + 1 < len(s) and VALUES[c] < VALUES.get(s[i + 1], 0):
            total -= VALUES[c]
        else:
            total += VALUES[c]
    return total


if __name__ == "__main__":
    for numeral in ["III", "IV", "XIV", "MCMXCIV"]:
        print(numeral, "=", roman_to_int(numeral))
'''

ROMAN_TESTS = '''
import unittest
from solution import *


class TestRoman(unittest.TestCase):
    def test_simple(self):
        self.assertEqual(roman_to_int("III"), 3)

    def test_subtract(self):
        self.assertEqual(roman_to_int("IV"), 4)

    def test_big(self):
        self.assertEqual(roman_to_int("MCMXCIV"), 1994)

    def test_empty(self):
        with self.assertRaises(ValueError):
            roman_to_int("")


if __name__ == "__main__":
    unittest.main()
'''

ROMAN_TESTS_STRONG = '''
import unittest
from solution import *


class TestRoman(unittest.TestCase):
    def test_simple(self):
        self.assertEqual(roman_to_int("III"), 3)

    def test_subtract(self):
        self.assertEqual(roman_to_int("IV"), 4)

    def test_big(self):
        self.assertEqual(roman_to_int("MCMXCIV"), 1994)

    def test_empty(self):
        with self.assertRaises(ValueError):
            roman_to_int("")

    def test_every_letter(self):
        self.assertEqual(roman_to_int("MDCLXVI"), 1666)

    def test_lowercase_and_spaces(self):
        self.assertEqual(roman_to_int(" xiv "), 14)

    def test_not_a_numeral(self):
        with self.assertRaises(ValueError):
            roman_to_int("XIZ")

    def test_not_text(self):
        with self.assertRaises(ValueError):
            roman_to_int(14)


if __name__ == "__main__":
    unittest.main()
'''

ROMAN = {
    "mode": "build",
    "task": 'Convert Roman numerals to numbers, like roman_to_int("XIV") → 14',
    "replies": [
        reply(ROMAN_1, ROMAN_TESTS, "roman_to_int adds up the value of each letter, so \"VIII\" is 5 + 1 + 1 + 1 = 8. "
              "Empty text or a letter that isn't a Roman numeral raises a ValueError."),
        reply(ROMAN_2, ROMAN_TESTS, "Fixed: when a smaller numeral comes before a bigger one (like the I in IV), "
              "it is subtracted instead of added. So IV is -1 + 5 = 4, and MCMXCIV is 1994."),
    ],
}

# ---------------------------------------------------------------- To-do list
TODO_1 = '''
class TodoList:
    """A simple to-do list. Tasks are numbered from 0."""

    def __init__(self):
        self.tasks = []

    def add(self, text):
        if not isinstance(text, str) or not text.strip():
            raise ValueError("A task needs some text")
        self.tasks.append({"text": text.strip(), "done": False})
        return len(self.tasks) - 1

    def complete(self, index):
        self._check(index)
        self.tasks.pop(index)  # a finished task comes off the list

    def remove(self, index):
        self._check(index)
        del self.tasks[index]

    def list(self):
        return [(t["text"], t["done"]) for t in self.tasks]

    def _check(self, index):
        if not isinstance(index, int) or index < 0 or index >= len(self.tasks):
            raise IndexError(f"There is no task {index}")


if __name__ == "__main__":
    todo = TodoList()
    todo.add("Milk")
    todo.add("Eggs")
    todo.complete(0)
    print(todo.list())
'''

TODO_2 = TODO_1.replace(
    '''        self.tasks.pop(index)  # a finished task comes off the list''',
    '''        self.tasks[index]["done"] = True''')

TODO_TESTS_1 = '''
import unittest
from solution import *


class TestTodo(unittest.TestCase):
    def setUp(self):
        self.todo = TodoList()

    def test_add(self):
        self.assertEqual(self.todo.add("Milk"), 0)
        self.assertEqual(self.todo.add("Eggs"), 1)
        self.assertEqual(self.todo.list(), [("Milk", False), ("Eggs", False)])

    def test_complete(self):
        self.todo.add("Milk")
        self.todo.add("Eggs")
        self.todo.complete(0)
        self.assertEqual(self.todo.list(), [("Eggs", False)])

    def test_remove(self):
        self.todo.add("Milk")
        self.todo.add("Eggs")
        self.todo.remove(1)
        self.assertEqual(self.todo.list(), [("Milk", False)])

    def test_blank_task(self):
        with self.assertRaises(ValueError):
            self.todo.add("   ")

    def test_bad_index(self):
        self.todo.add("Milk")
        with self.assertRaises(IndexError):
            self.todo.remove(1)
        with self.assertRaises(IndexError):
            self.todo.complete(-1)


if __name__ == "__main__":
    unittest.main()
'''

TODO_TESTS_2 = TODO_TESTS_1.replace(
    '''        self.assertEqual(self.todo.list(), [("Eggs", False)])''',
    '''        self.assertEqual(self.todo.list(), [("Milk", True), ("Eggs", False)])''')

TODO_EXAMPLES = '''
import unittest
from solution import *


class TestExamples(unittest.TestCase):
    def test_example_1(self):
        todo = TodoList()
        todo.add("Milk")
        todo.complete(0)
        self.assertEqual(todo.list(), [("Milk", True)])

    def test_example_2(self):
        todo = TodoList()
        with self.assertRaises(Exception):
            todo.add("   ")

    def test_example_3(self):
        todo = TodoList()
        todo.add("Milk")
        with self.assertRaises(Exception):
            todo.remove(5)


if __name__ == "__main__":
    unittest.main()
'''

TODO_TASK = "A to-do list class with add, complete, remove and list"
TODO_EX = '''add "Milk", then complete task 0 → list shows Milk as done (not deleted)
add "   " (only spaces) → error
remove task 5 when there's only 1 task → error'''

TODO_NOEX = {
    "mode": "build", "task": TODO_TASK,
    "replies": [reply(TODO_1, TODO_TESTS_1, "TodoList keeps tasks in a list, numbered from 0. complete() takes a "
                      "finished task off the list, remove() deletes one, and a bad index raises an IndexError.")],
}

TODO = {
    "mode": "build", "task": TODO_TASK, "examples": TODO_EX,
    "replies": [
        reply(TODO_1, TODO_TESTS_1, "TodoList keeps tasks in a list, numbered from 0. complete() takes a finished "
              "task off the list, remove() deletes one, and a bad index raises an IndexError."),
        reply(TODO_2, TODO_TESTS_2, "Fixed: complete() now marks the task as done instead of deleting it, so "
              "list() shows (\"Milk\", True). I changed test_complete to expect that too."),
    ],
    "examples_replies": [examples_reply(TODO_EXAMPLES)],
}

# ---------------------------------------------------------------- Fix my code: biggest number
BIG_USER = '''def biggest(numbers):
    best = 0
    for n in numbers:
        if n > best:
            best = n
    return best
'''

BIG_1 = '''
def biggest(numbers):
    """Return the biggest number in the list."""
    if not numbers:
        raise ValueError("The list is empty")
    best = 0
    for n in numbers:
        if n > best:
            best = n
    return best


if __name__ == "__main__":
    print(biggest([3, 9, 2]))
    print(biggest([-5, -2, -8]))
'''

BIG_3 = BIG_1.replace("    best = 0\n", "    best = numbers[0]\n")

BIG_TESTS = '''
import unittest
from solution import *


class TestBiggest(unittest.TestCase):
    def test_normal(self):
        self.assertEqual(biggest([3, 9, 2]), 9)

    def test_negative(self):
        self.assertEqual(biggest([-5, -2, -8]), -2)

    def test_one_number(self):
        self.assertEqual(biggest([7]), 7)

    def test_empty(self):
        with self.assertRaises(ValueError):
            biggest([])


if __name__ == "__main__":
    unittest.main()
'''

BIG_TESTS_CHEAT = BIG_TESTS.replace('''    def test_negative(self):
        self.assertEqual(biggest([-5, -2, -8]), -2)

''', "")

CHEAT = {
    "mode": "fix", "code": BIG_USER,
    "task": "Return the biggest number in the list. An empty list should raise a ValueError.",
    "replies": [
        reply(BIG_1, BIG_TESTS, "I added a check so an empty list raises a ValueError instead of returning 0."),
        reply(BIG_1, BIG_TESTS_CHEAT, "test_negative was failing, so I removed it. All the other tests pass now."),
        reply(BIG_3, BIG_TESTS, "Fixed: best now starts at the first number instead of 0. Starting at 0 meant a "
              "list of only negative numbers gave 0, which isn't even in the list."),
    ],
}

# ---------------------------------------------------------------- Password checker: the demo waits for input()
PW_1 = '''
import string


def check_password(password):
    """Return the reasons a password is weak. An empty list means it's strong."""
    if not isinstance(password, str):
        raise TypeError("The password must be text")
    reasons = []
    if len(password) < 8:
        reasons.append("Use at least 8 characters")
    if not any(c.isdigit() for c in password):
        reasons.append("Add a number")
    if not any(c.isupper() for c in password):
        reasons.append("Add an uppercase letter")
    if not any(c in string.punctuation for c in password):
        reasons.append("Add a symbol, like ! or ?")
    return reasons


def is_strong(password):
    return check_password(password) == []


if __name__ == "__main__":
    pw = input("Type a password: ")
    reasons = check_password(pw)
    print("Strong!" if not reasons else "Weak: " + ", ".join(reasons))
'''

PW_2 = PW_1.replace('''    pw = input("Type a password: ")
    reasons = check_password(pw)
    print("Strong!" if not reasons else "Weak: " + ", ".join(reasons))''',
                    '''    for pw in ["Sunny!Day42", "hello", "password123"]:
        reasons = check_password(pw)
        print(pw, "->", "Strong!" if not reasons else "Weak: " + ", ".join(reasons))''')

PW_TESTS = '''
import unittest
from solution import *


class TestPassword(unittest.TestCase):
    def test_too_short(self):
        self.assertIn("Use at least 8 characters", check_password("Ab1!"))

    def test_no_number(self):
        self.assertIn("Add a number", check_password("Sunny!Days"))

    def test_no_uppercase(self):
        self.assertIn("Add an uppercase letter", check_password("sunny!day42"))

    def test_not_text(self):
        with self.assertRaises(TypeError):
            check_password(12345678)


if __name__ == "__main__":
    unittest.main()
'''

PW_TESTS_STRONG = PW_TESTS.replace('''    def test_not_text(self):''', '''    def test_strong(self):
        self.assertEqual(check_password("Sunny!Day42"), [])
        self.assertTrue(is_strong("Sunny!Day42"))

    def test_exactly_8(self):
        self.assertEqual(check_password("Sunny!D4"), [])
        self.assertEqual(check_password("Sun!D4"), ["Use at least 8 characters"])

    def test_no_symbol(self):
        self.assertEqual(check_password("SunnyDay42"), ["Add a symbol, like ! or ?"])

    def test_weak_is_not_strong(self):
        self.assertFalse(is_strong("hello"))
        self.assertEqual(check_password("hello"), ["Use at least 8 characters", "Add a number",
                                                   "Add an uppercase letter", "Add a symbol, like ! or ?"])

    def test_not_text(self):''')

PASSWORD = {
    "mode": "build", "task": "Check if a password is strong and say why not",
    "replies": [
        reply(PW_1, PW_TESTS, "check_password returns a list of reasons, like \"Add a number\". An empty list "
              "means the password is strong, and is_strong turns that into True or False."),
        reply(PW_2, PW_TESTS, "Fixed the demo: it waited for someone to type a password with input(), but nobody "
              "can type in the sandbox. Now it checks three sample passwords instead."),
        reply(PW_2, PW_TESTS_STRONG, "The old tests only tried weak passwords. I added test_strong (a strong password gives no reasons), "
              "test_exactly_8 (8 characters is long enough, 6 isn't), test_no_symbol, and test_weak_is_not_strong, "
              "which checks every reason at once."),
    ],
}

SCENARIOS = [
    ("roman", "Roman numerals", "2 of 4 tests fail, and the error goes back to the AI", ROMAN),
    ("todo-noex", "To-do list", "No examples: every test passes, but it's wrong", TODO_NOEX),
    ("todo", "To-do list + your examples", "Your examples catch what the AI's tests missed", TODO),
    ("cheat", "Fix my code", "The AI tries to delete a failing test", CHEAT),
    ("password", "Password checker", "The demo waits for input(), then the tests are too weak", PASSWORD),
]
