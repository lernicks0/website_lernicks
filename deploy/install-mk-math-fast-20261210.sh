#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

[[ $(id -u) == 0 ]] || { echo '请通过 sudo bash 运行。' >&2; exit 1; }
release=${1:?请传入完整的发布提交 ID}
[[ $release =~ ^[a-f0-9]{40}$ ]]
if ! command -v node >/dev/null || ! command -v pm2 >/dev/null; then
  export NVM_DIR=/root/.nvm
  set +eu
  [ ! -s "$NVM_DIR/nvm.sh" ] || . "$NVM_DIR/nvm.sh"
  set -Eeuo pipefail
fi
for tool in node pm2 curl flock sha256sum; do command -v "$tool" >/dev/null; done

live=/root/mk
[[ $(readlink -f "$live") == "$live" && -d "$live" ]]
pm2 describe mk-server >/dev/null
exec 9>/root/.mk-performance-install.lock
flock -n 9

files=(server.js document.html html-support.js)
old_hashes=(
  ae7f5bd54cd0add2c839089c3ed1456b1f6e3534dddc8b30a963f7a2513e229c
  aeb80e341eb6a4820c892d279b33ca7049eb12c3b75498c1140b2001e7154068
  fd277c6b866ac752b16211763e7ad64eb7a1f53aca6a5b7ce4bb3beadf9bf456
)
new_hashes=(
  e9ea0fe0f13fa4e61be694d734961e8e406d7bb10ec87dfbab0b2365f693ed2e
  5dbae8a40c0085b7c018a0d3131775da02fc8b5cfbe7df674b9a36b1948c8a6d
  fb53c6b6f08b6beb0f91d718db753bf68ddbe2fded2eed7b65c91387ad926b80
)

stage=$(mktemp -d "$live/.mk-math-fast-stage-XXXXXXXX")
cleanup() {
  rm -f -- "$stage/server.js" "$stage/document.html" "$stage/html-support.js" "$stage/served.html" "$stage/served.js"
  rmdir -- "$stage"
}
trap cleanup EXIT
base=http://127.0.0.1:1151
check_live() {
  local asset
  curl --noproxy '*' -fsS --max-time 3 "$base/" -o "$stage/served.html" || return 1
  asset=$(node -e '
    const fs = require("node:fs");
    const html = fs.readFileSync(process.argv[1], "utf8");
    const template = fs.readFileSync(process.argv[2], "utf8");
    const asset = html.match(/src="(\/mk-assets\/[a-f0-9]{20}\/html-support\.js)"/);
    if (!asset || html !== template.replaceAll("__MK_ASSET_VERSION__", asset[1].split("/")[2])) process.exit(1);
    process.stdout.write(asset[1]);
  ' "$stage/served.html" "$live/index.html") || return 1
  curl --noproxy '*' -fsS --max-time 3 "$base$asset" -o "$stage/served.js" || return 1
  cmp -s "$live/html-support.js" "$stage/served.js"
}

already_installed=true
for i in "${!files[@]}"; do
  file=${files[$i]}
  [[ -f "$live/$file" && ! -L "$live/$file" ]]
  current=$(sha256sum "$live/$file")
  current=${current%% *}
  if [[ $current != "${new_hashes[$i]}" ]]; then
    [[ $current == "${old_hashes[$i]}" ]] || { echo "版本不匹配，安装已停止：$file" >&2; exit 1; }
    already_installed=false
  fi
done
if [[ $already_installed == true ]] && check_live; then
  echo 'MK_MATH_FAST_SUCCESS already installed'
  exit 0
fi

url="https://cdn.jsdelivr.net/gh/lernicks0/website_lernicks@$release/mk"
for i in "${!files[@]}"; do
  file=${files[$i]}
  curl -fLsS --connect-timeout 15 --max-time 60 --retry 3 -o "$stage/$file" "$url/$file"
  echo "${new_hashes[$i]}  $stage/$file" | sha256sum -c -
done
node --check "$stage/server.js"
node --check "$stage/html-support.js"

backup=$(mktemp -d /root/mk-math-fast-code-backup-XXXXXXXX)
for file in "${files[@]}"; do cp -a -- "$live/$file" "$backup/$file"; done
rollback() {
  trap - ERR INT TERM
  local file
  for file in "${files[@]}"; do cp -a -- "$backup/$file" "$live/$file"; done
  pm2 restart mk-server || true
  echo "更新失败，已尝试恢复原程序。备份 $backup" >&2
  exit 1
}
trap rollback ERR INT TERM
for file in "${files[@]}"; do
  chmod --reference="$live/$file" "$stage/$file"
  chown --reference="$live/$file" "$stage/$file"
  mv -f -- "$stage/$file" "$live/$file"
done
pm2 restart mk-server

healthy=false
for attempt in {1..10}; do
  if check_live; then healthy=true; break; fi
  sleep 1
done
[[ $healthy == true ]]
trap - ERR INT TERM
echo "MK_MATH_FAST_SUCCESS backup=$backup"
