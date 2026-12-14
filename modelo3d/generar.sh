#!/usr/bin/env bash
# Genera las animaciones del modelo 3D y las copia a la app.
# Uso: ./generar.sh id1 id2 ...   (sin ids: todos los de ejercicios.json)
#      ./generar.sh --cuerpos      (vuelve a crear los dos cuerpos)
set -euo pipefail
cd "$(dirname "$0")"
if [[ "${1:-}" == "--cuerpos" ]]; then
  for g in "1.0 h" "0.0 m"; do set -- $g
    blender -b -P cuerpo.py -- "$1" | grep -E "LISTO|Error" || true
    blender -b "cuerpo_$2.blend" -P exportar.py -- cuerpo "$2" | grep -E "EXPORTADO|Error" || true
  done
  cp salida/cuerpo_*.glb ../app/public/modelos/; exit
fi
ids=("$@")
[[ ${#ids[@]} -eq 0 ]] && mapfile -t ids < <(python3 -c "import json; print('\n'.join(k for k in json.load(open('ejercicios.json')) if not k.startswith('_')))")
(cd ../app && node scripts/exportar-poses3d.mjs "$(IFS=,; echo "${ids[*]}")" > /dev/null)
for id in "${ids[@]}"; do
  blender -b cuerpo_h.blend -P animar.py -- "$id" 2>&1 | grep -E "^LISTO|Error|Traceback" || true
  blender -b "tmp/$id.blend" -P exportar.py -- anim "$id" 2>&1 | grep -E "EXPORTADO|Error" || true
  cp "salida/$id.glb" ../app/public/modelos/
done
