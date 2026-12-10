import time

import loguru


class LoguruTimer:
    def __init__(self, name: str):
        self.name = name
        self.start = 0
        self.end = 0

    def __enter__(self):
        # pyrefly: ignore[bad-assignment]
        self.start = time.time()
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        # pyrefly: ignore[bad-assignment]
        self.end = time.time()
        loguru.logger.trace(f"{self.name} took {self.end - self.start:.3f} seconds")
