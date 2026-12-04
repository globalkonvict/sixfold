#!/bin/sh
# Linux checks in Docker, against a copy of the working tree (your node_modules and editors are never touched):
# build, unit tests and checks, packaging, shellcheck, installer dry runs, and the round trip on a private VS Code
# under xvfb. Run from anywhere: sh test/linux/run.sh   (needs Docker; downloads VS Code for Linux inside the container)
set -eu
IMAGE="${SIXFOLD_LINUX_IMAGE:-mcr.microsoft.com/playwright:v1.65.2-noble}"
cd "$(dirname "$0")/../.."
git ls-files -co --exclude-standard -z | COPYFILE_DISABLE=1 tar --null -T - -cf - |
docker run --rm -i --security-opt seccomp=unconfined "$IMAGE" bash -c '
  set -eu
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq && apt-get install -y -qq --no-install-recommends libxkbfile1 libsecret-1-0 shellcheck xauth >/dev/null
  mkdir -p /home/pwuser/repo && tar -xf - -C /home/pwuser/repo && chown -R pwuser /home/pwuser/repo
  su pwuser -c "
    set -eu; cd ~/repo
    echo \"== node \$(node --version), \$(uname -sm)\"
    npm ci --no-audit --no-fund --loglevel=error
    npm run -s build && npm test && npm run -s package
    echo \"== shellcheck\"; shellcheck -s sh packages/installer/install.sh && echo ok
    echo \"== round trip\"; xvfb-run -a npm run test:roundtrip
    CLI=\$(ls -d ~/repo/.vscode-test/vscode-linux-*/bin/code | head -1)
    echo \"== install.sh, Node route, dry run\"; SIXFOLD_PACKAGE=\$PWD/packages/installer sh packages/installer/install.sh --theme liquid --dry-run --cli \$CLI
    echo \"== install.sh, fallback route, dry run\"; PATH=\$(dirname \$CLI):\$PATH SIXFOLD_FORCE_FALLBACK=1 sh packages/installer/install.sh --dry-run
    echo \"== status\"; node packages/installer/dist/cli.cjs status --cli \$CLI
  "
'
