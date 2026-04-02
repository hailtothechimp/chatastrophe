// Boston Accent Translator for Scriptable

var KEYCHAIN_KEY = "ANTHROPIC_API_KEY";
var MODEL = "claude-sonnet-4-6";
var LOG_FILE = "Boston Translations.txt";
var SCRIPT_URL = [
  "https://raw.githubusercontent.com",
  "/hailtothechimp/chatastrophe",
  "/claude/scriptable-boston-translator-0hibV",
  "/scriptable/boston-translator.js"
].join("");

var SYSTEM = [
  "You are a Boston accent translator. Convert any text into a thick, authentic Boston accent in written form.",
  "",
  "Rules:",
  "- Drop the R ONLY after ah vowel sounds: car=cah, park=pahk, Harvard=Hahvahd, water=watah, here=heah, there=theah, where=wheah, yard=yahd, far=fah.",
  "- Do NOT touch er/ir/ur words at all: work, were, word, bird, first, nurse, her, person, certain, sister, winter. No changes to these words.",
  "- NEVER add an R to any word that does not already have one.",
  "- Short o becomes aw: economy=ecawnomy, Boston=Bawston, coffee=cawffee, got=gawt, not=nawt, lobster=lawbstah, stop=stawp, on=awn.",
  "- Drop terminal G on -ing words: going=goin, parking=pahkin, taking=takin.",
  "- Use wicked as an intensifier occasionally.",
  "- Dogs or pets become vahmints.",
  "- them becomes em.",
  "- Output ONLY the translated text. No explanation, no quotes."
].join("\n");

// Silently fetch latest version from GitHub and overwrite this file if changed.
// Returns false if an update was installed (caller should call Script.complete()).
async function checkForUpdate() {
  try {
    var req = new Request(SCRIPT_URL);
    var latest = await req.loadString();
    var fm = FileManager.iCloud();
    var current = fm.readString(module.filename);
    if (latest.trim() === current.trim()) return true;
    fm.writeString(module.filename, latest);
    var a = new Alert();
    a.title = "Script updated!";
    a.message = "Boston Translator was updated. Run it again to use the new version.";
    a.addAction("OK");
    await a.present();
    return false;
  } catch (e) {
    return true; // update check failed — continue normally
  }
}

async function setup() {
  if (Keychain.contains(KEYCHAIN_KEY)) return Keychain.get(KEYCHAIN_KEY);
  var a = new Alert();
  a.title = "API Key Required";
  a.message = "Enter your Anthropic API key. Saved to iOS Keychain.";
  a.addTextField("sk-ant-...");
  a.addAction("Save");
  a.addCancelAction("Cancel");
  if (await a.present() === -1) return null;
  var key = a.textFieldValue(0).trim();
  if (!key) throw new Error("Key cannot be empty.");
  Keychain.set(KEYCHAIN_KEY, key);
  return key;
}

async function getInput() {
  var clip = Pasteboard.paste();
  if (clip && clip.trim().length > 0) {
    var preview = clip.trim().slice(0, 80) + (clip.trim().length > 80 ? "..." : "");
    var a = new Alert();
    a.title = "Translate clipboard?";
    a.message = preview;
    a.addAction("Yes");
    a.addAction("Type instead");
    a.addCancelAction("Cancel");
    var choice = await a.present();
    if (choice === -1) return null;
    if (choice === 0) return clip.trim();
  }
  var a2 = new Alert();
  a2.title = "Boston Accent Translator";
  a2.message = "Type somethin normal. Get it back wicked Boston.";
  a2.addTextField("I am going to park the car near Harvard.");
  a2.addAction("Translate");
  a2.addCancelAction("Cancel");
  if (await a2.present() === -1) return null;
  return a2.textFieldValue(0).trim();
}

async function translate(key, text) {
  var req = new Request("https://api.anthropic.com/v1/messages");
  req.method = "POST";
  req.headers = {
    "x-api-key": key,
    "anthropic-version": "2023-06-01",
    "Content-Type": "application/json"
  };
  req.body = JSON.stringify({
    model: MODEL,
    max_tokens: 1024,
    system: SYSTEM,
    messages: [{ role: "user", content: text }]
  });
  var data = await req.loadJSON();
  if (data.error) throw new Error(data.error.message);
  var block = (data.content || []).find(function(b) { return b.type === "text"; });
  if (!block) throw new Error("No text in response.");
  return block.text;
}

async function showResult(original, result) {
  Pasteboard.copyString(result);

  var fm = FileManager.iCloud();
  var path = fm.joinPath(fm.documentsDirectory(), LOG_FILE);
  var stamp = new Date().toLocaleString();
  var entry = "== " + stamp + " ==\n\nOriginal:\n" + original + "\n\nBoston:\n" + result + "\n\n";
  var existing = fm.fileExists(path) ? fm.readString(path) : "";
  fm.writeString(path, entry + existing);

  var html = [
    "<html><head><meta name='viewport' content='width=device-width,initial-scale=1'>",
    "<style>",
    "body{font-family:-apple-system,sans-serif;padding:20px 24px;background:#f9f9f9;color:#111}",
    "h2{font-size:15px;color:#888;margin:0 0 8px;text-transform:uppercase;letter-spacing:.05em}",
    "p{font-size:19px;line-height:1.6;background:#fff;padding:16px;border-radius:12px;margin:0 0 24px;box-shadow:0 1px 4px rgba(0,0,0,.08)}",
    ".note{font-size:13px;color:#aaa;text-align:center;margin-top:8px}",
    "</style></head><body>",
    "<h2>Original</h2><p>" + original.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/\n/g,"<br>") + "</p>",
    "<h2>Boston</h2><p>" + result.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/\n/g,"<br>") + "</p>",
    "<p class='note'>Copied to clipboard.<br>Saved to <em>Boston Translations.txt</em> in iCloud Drive.</p>",
    "</body></html>"
  ].join("");

  var wv = new WebView();
  await wv.loadHTML(html);
  await wv.present(false);
}

async function showError(e) {
  var a = new Alert();
  a.title = "Somethin Went Wrong";
  a.message = e.message || String(e);
  a.addAction("OK");
  await a.present();
}

try {
  var ok = await checkForUpdate();
  if (ok) {
    var key = await setup();
    if (key) {
      var text = await getInput();
      if (text) {
        var result = await translate(key, text);
        await showResult(text, result);
      }
    }
  }
} catch (e) {
  await showError(e);
}
Script.complete();
