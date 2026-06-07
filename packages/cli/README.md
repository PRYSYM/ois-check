# @ois/check-cli

Fingerprint a file, key, domain, or text as OIS symbols from the shell.

```bash
# from a clone (no install needed):
node packages/cli/bin/ois-check.js ./release.tar.gz

# or, once linked / published:
ois-check ./release.tar.gz
```

## Usage

```
ois-check [input] [options]

  input            a string, a file path, or "-" for stdin.
                   An existing file path defaults to context "file";
                   anything else defaults to "text".

  -c, --context    bytes | text | domain | file | spki | ssh-key | bind
  -l, --length     1..8                     (default 6)
  -p, --pool       full | clear | distinct  (default distinct)
      --json       print the full result as JSON
  -h, --help
```

## Examples

```bash
ois-check ./release.tar.gz                       # verify a download
ois-check -c domain example.com                  # site identity
ois-check -c ssh-key ~/.ssh/id_ed25519.pub       # your SSH key's symbols
echo -n "hello" | ois-check -                    # from stdin
ois-check -c text -p full -l 5 "compare me"      # full pool, 5 symbols
```

Output:

```
🍼-🍩-🤥-🏺-💷-📿
baby-doughnut-lying-amphora-cloudbow-prayer
distinct · 6 symbols · ~58.2 bits · domain
```

## License

MIT
