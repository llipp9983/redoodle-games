from pathlib import Path
import base64,json
p=Path(__file__).resolve().parent
a={x.stem:"data:image/webp;base64,"+base64.b64encode(x.read_bytes()).decode() for x in sorted((p/"assets").glob("*.webp"))}
html=(p/"index.template.html").read_text(encoding="utf8").replace("<!-- GAME_SCRIPTS -->", "<script>const ASSETS="+json.dumps(a)+";\n"+(p/"build/game.js").read_text(encoding="utf8")+"</script>")
(p/"index.html").write_text(html,encoding="utf8")
