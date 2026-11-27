import asyncio, pathlib, time
from aiosmtpd.controller import Controller
OUT = pathlib.Path("/tmp/smtp-out"); OUT.mkdir(exist_ok=True)
class H:
    async def handle_DATA(self, server, session, envelope):
        (OUT / f"{time.time_ns()}.eml").write_bytes(envelope.content)
        return "250 OK"
c = Controller(H(), hostname="127.0.0.1", port=1025); c.start()
print("smtp sink on 1025", flush=True)
while True: time.sleep(3600)
