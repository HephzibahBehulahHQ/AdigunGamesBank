/** Defer owned external entry openings, leaving HTML bodies/end tags intact. */
export function deferNativeEntries(html) {
  return html.replace(/<script\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi,opening=>{
    const source=opening.match(/\bsrc\s*=\s*(["'])(.*?)\1/i);
    if(!source)throw Error('Native entries require an explicit external source');
    const src=source[2];
    if(src.startsWith('/product-'))return opening;
    if(/[<>"']/.test(src))throw Error('Invalid owned native entry reference');
    const type=/\btype\s*=\s*["']module["']/i.test(opening)?'module':'classic';
    return '<script type="application/x-gamesbank-native" data-gamesbank-native-type="'+type+'" data-gamesbank-native-src="'+src+'">';
  });
}
