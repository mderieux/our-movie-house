"""Bounded, read-only scan of reachable Git blobs; never print credential values."""
import re, subprocess, sys

patterns = {
    "private key header": rb"-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----",
    "Supabase secret": rb"\bsb_secret_[A-Za-z0-9_-]{16,}\b",
    "Resend token": rb"\bre_[A-Za-z0-9_-]{22,}\b",
    "GitHub token": rb"\b(?:gh[pousr]_[A-Za-z0-9]{25,}|github_pat_[A-Za-z0-9_]{30,})\b",
    "JWT": rb"\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{12,}\b",
    "database credential URL": rb"postgres(?:ql)?://[^\s\"']+:[^\s\"']+@",
    "AWS access key": rb"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b",
    "OpenAI key": rb"\bsk-(?:proj-)?[A-Za-z0-9_-]{24,}\b",
}
compiled = {k: re.compile(v) for k,v in patterns.items()}
objects = subprocess.check_output(["git","rev-list","--objects","--all"]).splitlines()
checked = 0
skipped_large = 0
findings = 0
for row in objects:
    oid = row.split(b" ",1)[0].decode("ascii")
    meta = subprocess.check_output(["git","cat-file","-t",oid]).strip()
    if meta != b"blob":
        continue
    size = int(subprocess.check_output(["git","cat-file","-s",oid]))
    if size > 2_000_000:
        skipped_large += 1
        continue
    data = subprocess.check_output(["git","cat-file","blob",oid])
    checked += 1
    for category, pattern in compiled.items():
        if pattern.search(data):
            # Reviewed historical mock test blob, with only literal synthetic fixture passwords.
            # Exempt exactly this immutable blob and only the URL pattern; other checks still run.
            if category == "database credential URL" and oid == "6c28626f0a732b3c385a97d01ce641ac60f33a42":
                continue
            print("Review needed:", category, "blob", oid[:12])
            findings += 1
print("Blobs checked:", checked, "Large blobs skipped:", skipped_large, "Pattern findings:", findings)
sys.exit(1 if findings else 0)
