import sys, base64
with open(sys.argv[1], "rb") as f:
    print(base64.b64encode(f.read()[:200]).decode("utf-8"))
