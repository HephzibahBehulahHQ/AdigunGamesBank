const rows=[
 ["Forgot password?","Passwort vergessen?","Ṣé o gbàgbé ọ̀rọ̀ aṣínà?","You forget password?"],
 ["Back to sign in","Zurück zur Anmeldung","Padà sí ìwọlé","Back to sign in"],
 ["Close","Schließen","Pa dé","Close"],
 ["Show password","Passwort anzeigen","Fi ọ̀rọ̀ aṣínà hàn","Show password"],
 ["Hide password","Passwort verbergen","Fi ọ̀rọ̀ aṣínà pamọ́","Hide password"],
 ['Your code was verified. Select Start again to check the session without sending another code.','Dein Code wurde bestätigt. Wähle Neu beginnen, um die Sitzung ohne neuen Code zu prüfen.','A ti jẹ́rìí kóòdù rẹ. Yan Bẹ̀rẹ̀ lẹ́ẹ̀kan sí i láti ṣàyẹ̀wò ìwọlé láì fi kóòdù tuntun ránṣẹ́.','Your code don verify. Choose Start again to check the session without sending new code.'],
 ['The sign-in could not be confirmed. Check site cookies, then sign in again.','Die Anmeldung konnte nicht bestätigt werden. Prüfe Website-Cookies und melde dich erneut an.','A kò lè jẹ́rìí ìwọlé. Ṣàyẹ̀wò kúkì ojúlé, kí o tún wọlé.','We no fit confirm sign-in. Check site cookies, then sign in again.'],
 ['The account changed in another tab. Sign in again.','Das Konto wurde in einem anderen Tab gewechselt. Melde dich erneut an.','Àkọọ́lẹ̀ ti yí padà nínú táàbù míì. Tún wọlé.','Account don change for another tab. Sign in again.'],
 ['Browser account storage is unavailable. Enable site storage to sign in.','Der Kontospeicher des Browsers ist nicht verfügbar. Erlaube Website-Speicher zum Anmelden.','Ìpamọ́ àkọọ́lẹ̀ aṣàwákiri kò sí. Gba ìpamọ́ ojúlé láàyè láti wọlé.','Browser account storage no dey available. Allow site storage to sign in.'],
 ['Stored login metadata cannot be restored. Start again to sign in.','Gespeicherte Anmeldedaten können nicht wiederhergestellt werden. Beginne die Anmeldung erneut.','A kò lè mú àlàyé ìwọlé tí a pa mọ́ padà. Bẹ̀rẹ̀ lẹ́ẹ̀kan sí i láti wọlé.','We no fit restore saved login information. Start again to sign in.'],
 ['This browser cannot coordinate private account changes. Use a current browser.','Dieser Browser kann private Kontowechsel nicht koordinieren. Verwende einen aktuellen Browser.','Aṣàwákiri yìí kò lè ṣàkóso ìyípadà àkọọ́lẹ̀ aládàáni. Lo aṣàwákiri tuntun.','This browser no fit coordinate private account changes. Use current browser.'],
 ['This browser has reached the account limit. Sign out other GamesBank tabs and try again.','Dieser Browser hat das Kontolimit erreicht. Melde andere GamesBank-Tabs ab und versuche es erneut.','Aṣàwákiri yìí ti dé ààlà àkọọ́lẹ̀. Jáde kúrò nínú àwọn táàbù GamesBank yòókù, kí o tún gbìyànjú.','This browser don reach account limit. Sign out other GamesBank tabs and try again.'],
 ['Account','Konto','Àkọọ́lẹ̀','Account'],
 ['AdigunGamesBank account','AdigunGamesBank-Konto','Àkọọ́lẹ̀ AdigunGamesBank','AdigunGamesBank account'],
 ['Action','Aktion','Ìṣe','Action'],['Email','E-Mail','Ímeèlì','Email'],['Password','Passwort','Ọ̀rọ̀ aṣínà','Password'],['Email code','E-Mail-Code','Kóòdù ímeèlì','Email code'],
 ['Sign in','Anmelden','Wọlé','Sign in'],['Create account','Konto erstellen','Ṣẹ̀dá àkọọ́lẹ̀','Create account'],['Reset password','Passwort zurücksetzen','Tún ọ̀rọ̀ aṣínà ṣe','Reset password'],
 ['Send email code','E-Mail-Code senden','Fi kóòdù ímeèlì ránṣẹ́','Send email code'],['Verify email code','E-Mail-Code bestätigen','Jẹ́rìí kóòdù ímeèlì','Confirm email code'],
 ['Start again','Neu beginnen','Bẹ̀rẹ̀ lẹ́ẹ̀kan sí i','Start again'],['Continue','Weiter','Tẹ̀síwájú','Continue'],['Sign out','Abmelden','Jáde','Sign out'],
 ['Start four-minute trial','Vierminütige Testphase starten','Bẹ̀rẹ̀ àdánwò ìṣẹ́jú mẹ́rin','Start four-minute trial'],['Back to game library','Zur Spielebibliothek','Padà sí àkójọ eré','Back to game library'],
 ['Use your GamesBank account to continue. Browse the library free; entering the Studio starts one four-minute guest trial.','Mit deinem GamesBank-Konto fortfahren. Die Bibliothek ist frei zugänglich; beim Öffnen des Studios beginnt eine einmalige vierminütige Testphase.','Lo àkọọ́lẹ̀ GamesBank rẹ láti tẹ̀síwájú. Àkójọ eré jẹ́ ọ̀fẹ́; ṣíṣí Studio bẹ̀rẹ̀ àdánwò ìṣẹ́jú mẹ́rin lẹ́ẹ̀kan.','Use your GamesBank account continue. Library dey free; when you enter Studio, one four-minute guest trial go start.'],
 ['Check your GamesBank email and password.','Prüfe deine GamesBank-E-Mail und dein Passwort.','Ṣàyẹ̀wò ímeèlì àti ọ̀rọ̀ aṣínà GamesBank rẹ.','Check your GamesBank email and password.'],
 ['That code is incorrect or expired.','Der Code ist falsch oder abgelaufen.','Kóòdù yẹn kò tọ́ tàbí ó ti parí.','That code no correct or e don expire.'],
 ['Request a new email code to continue.','Fordere einen neuen E-Mail-Code an.','Béèrè kóòdù ímeèlì tuntun láti tẹ̀síwájú.','Request new email code to continue.'],
 ['Try signing in or resetting your GamesBank password.','Melde dich an oder setze dein GamesBank-Passwort zurück.','Gbìyànjú láti wọlé tàbí tún ọ̀rọ̀ aṣínà GamesBank rẹ ṣe.','Try sign in or reset your GamesBank password.'],
 ['Too many requests. Wait a minute and try again.','Zu viele Anfragen. Warte eine Minute und versuche es erneut.','Ìbéèrè ti pọ̀. Dúró fún ìṣẹ́jú kan, kí o tún gbìyànjú.','Requests too plenty. Wait one minute and try again.'],
 ['Account service unavailable. Try again.','Kontodienst nicht verfügbar. Versuche es erneut.','Iṣẹ́ àkọọ́lẹ̀ kò sí ní báyìí. Tún gbìyànjú.','Account service no dey available. Try again.'],
 ['Account service unavailable. Your workspace is preserved; try again.','Kontodienst nicht verfügbar. Dein Arbeitsbereich bleibt erhalten; versuche es erneut.','Iṣẹ́ àkọọ́lẹ̀ kò sí ní báyìí. A pa iṣẹ́ rẹ mọ́; tún gbìyànjú.','Account service no dey available. Your workspace still safe; try again.'],
 ['Enter the code sent to your email.','Gib den per E-Mail gesendeten Code ein.','Tẹ kóòdù tí a fi ránṣẹ́ sí ímeèlì rẹ.','Enter the code we send to your email.'],
 ['Enter the code already sent to your email. No new code was requested.','Gib den bereits gesendeten E-Mail-Code ein. Es wurde kein neuer Code angefordert.','Tẹ kóòdù tí a ti fi ránṣẹ́ sí ímeèlì rẹ. A kò béèrè kóòdù tuntun.','Enter the code we don send before. We no request new code.'],
 ['Account verified. Sign in with your password and a new email code.','Konto bestätigt. Melde dich mit Passwort und einem neuen E-Mail-Code an.','A ti jẹ́rìí àkọọ́lẹ̀ rẹ. Wọlé pẹ̀lú ọ̀rọ̀ aṣínà rẹ àti kóòdù ímeèlì tuntun.','Account don verify. Sign in with your password and fresh email code.'],
 ['Password updated. Sign in with your new password and email code.','Passwort aktualisiert. Melde dich mit neuem Passwort und E-Mail-Code an.','A ti tún ọ̀rọ̀ aṣínà ṣe. Wọlé pẹ̀lú ọ̀rọ̀ aṣínà tuntun àti kóòdù ímeèlì.','Password don change. Sign in with your new password and email code.'],
 ['Your session ended. Sign in to resume your workspace.','Deine Sitzung ist abgelaufen. Melde dich an, um fortzufahren.','Àkókò ìwọlé rẹ ti parí. Wọlé láti tẹ̀síwájú iṣẹ́ rẹ.','Your session don end. Sign in to continue your workspace.'],
 ['Your guest trial ended. Sign in to resume your workspace.','Deine Testphase ist abgelaufen. Melde dich an, um fortzufahren.','Àdánwò àlejò rẹ ti parí. Wọlé láti tẹ̀síwájú iṣẹ́ rẹ.','Your guest trial don end. Sign in to continue your workspace.'],
 ['Your session ended. Sign in to continue.','Deine Sitzung ist abgelaufen. Bitte melde dich an.','Àkókò ìwọlé rẹ ti parí. Wọlé láti tẹ̀síwájú.','Your session don end. Sign in to continue.'],
 ['Your guest trial ended. Sign in to continue.','Deine Testphase ist abgelaufen. Bitte melde dich an.','Àdánwò àlejò rẹ ti parí. Wọlé láti tẹ̀síwájú.','Your guest trial don end. Sign in to continue.'],
 ['Your guest trial is unavailable. Sign in to continue.','Die Testphase ist nicht verfügbar. Bitte melde dich an.','Àdánwò àlejò kò sí. Wọlé láti tẹ̀síwájú.','Guest trial no dey available. Sign in to continue.'],
 ['Signed out.','Abgemeldet.','O ti jáde.','You don sign out.'],
 ['Signed out on this browser. Remote revocation could not be confirmed.','In diesem Browser abgemeldet. Die serverseitige Abmeldung konnte nicht bestätigt werden.','O ti jáde nínú aṣàwákiri yìí. A kò lè jẹ́rìí ìjáde lórí ẹ̀rọ ìpamọ́.','You don sign out for this browser. We no fit confirm remote sign-out.']
];
const locales=['en','de','yo','pcm'];
export const accountTranslations=Object.fromEntries(locales.map((locale,index)=>[locale,new Map(rows.map(row=>[row[0],row[index]]))]));
export function accountLanguage(document){try{const stored=localStorage.getItem('adigun.interface-language');if(locales.includes(stored))return stored;}catch{}return locales.includes(document.documentElement.lang)?document.documentElement.lang:'en';}
export function localizeAccount(root,document,launcher){
 const originals=new WeakMap();
 function apply(){const lang=accountLanguage(document),dictionary=accountTranslations[lang],walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node;
  while((node=walker.nextNode())){const source=originals.get(node)??node.nodeValue;originals.set(node,source);const trimmed=source.trim(),translated=dictionary.get(trimmed)??trimmed;const value=source.replace(trimmed,translated);if(node.nodeValue!==value)node.nodeValue=value;}
  root.lang=lang;
  if(launcher){const label=dictionary.get("Account");launcher.setAttribute("aria-label",label);launcher.title=label;if(launcher.textContent.trim())launcher.textContent=label;}
 }
 const observer=new MutationObserver(apply);observer.observe(root,{subtree:true,childList:true,characterData:true});
 const languageObserver=new MutationObserver(apply);languageObserver.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 document.addEventListener('change',apply);addEventListener('storage',event=>{if(event.key==='adigun.interface-language')apply();});apply();return apply;
}
