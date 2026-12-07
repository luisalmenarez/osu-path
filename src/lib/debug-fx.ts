/**
 * A debugging switch in the URL: ?fx=nograin,noblur (or fx=none for all) puts fx-nograin,
 * fx-noblur… on <html>, and globals.css turns those effects off. Nobody without the parameter
 * gets a class. It runs inline before the first paint, so it is plain JavaScript in a string.
 */
export const FX_OPTIONS = ['nograin', 'noambient', 'noblur', 'nosticky', 'noanim', 'no3d'] as const;

export const FX_SCRIPT = `(function () {
  var all = ${JSON.stringify(FX_OPTIONS)};
  var asked = (new URLSearchParams(location.search).get('fx') || '').split(',');
  for (var i = 0; i < asked.length; i++) {
    var name = asked[i].trim();
    var names = name === 'none' ? all : all.indexOf(name) >= 0 ? [name] : [];
    for (var j = 0; j < names.length; j++) document.documentElement.classList.add('fx-' + names[j]);
  }
})();`;
