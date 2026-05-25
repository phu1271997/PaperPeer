# v0.2.16
# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }
from genlayer import *

class Contract(gl.Contract):
    """
    A minimal sanity contract designed to verify the GenLayer Studio deployment
    and basic read/write operations before deploying the full PaperPeer system.
    """
    test_map: TreeMap[str, str]

    def __init__(self):
        # GenVM automatically initializes TreeMap. Do NOT assign to self.test_map.
        pass

    @gl.public.write
    def write_test(self, key: str, value: str) -> str:
        """
        Write a key-value pair to GenLayer storage.
        """
        self.test_map[key] = value
        return f"Successfully wrote '{value}' to key '{key}'"

    @gl.public.view
    def read_test(self, key: str) -> str:
        """
        Read a value from GenLayer storage.
        """
        if key not in self.test_map:
            return "Key not found"
        return self.test_map[key]
