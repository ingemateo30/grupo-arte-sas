// Tailwind deja las condiciones de ancho como (width<=800px), que solo entienden los navegadores desde 2022 (iPhone, desde 2023):
// los de antes descartan la regla y el celular muestra el diseño de computador. Aquí vuelven a (max-width:800px).
const plugin = () => ({
  postcssPlugin: "anchos",
  OnceExit(raiz) {
    raiz.walkAtRules("media", (regla) => {
      regla.params = regla.params.replace(/\(\s*(width|height)\s*([<>])=\s*([^()]+)\)/g, (_, eje, signo, medida) => `(${signo === "<" ? "max" : "min"}-${eje}:${medida.trim()})`);
    });
  },
});
plugin.postcss = true;
module.exports = plugin;
