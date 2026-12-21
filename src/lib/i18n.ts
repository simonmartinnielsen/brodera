// Translations. English is the source of keys; every other language must
// translate every key (checked by the type system).
const en = {
  'tab.collection': 'Collection',
  'tab.new': 'New Design',
  'tab.settings': 'Settings',
  'common.back': 'Back',
  'common.cancel': 'Cancel',
  'common.save': 'Save',
  'common.goBack': 'Go back',
  'common.tryAgain': 'Try again',
  'common.notFound': 'Page not found.',
  'common.toCollection': 'Go to your collection',
  'collection.loading': 'Loading designs...',
  'collection.loadError': 'Could not load your designs',
  'collection.empty': 'No designs yet',
  'collection.emptyHint': 'Add your first embroidery pattern under',
  'collection.patternReady': 'Pattern ready',
  'collection.notProcessed': 'Not processed yet',
  'new.image': 'Design image',
  'new.library': 'Choose from library',
  'new.camera': 'Take photo',
  'new.removeImage': 'Remove image',
  'new.details': 'Design details',
  'new.name': 'Name *',
  'new.namePlaceholder': 'e.g. Rose Pattern',
  'new.description': 'Description (optional)',
  'new.descriptionPlaceholder': 'Add notes about your design...',
  'new.save': 'Save design',
  'new.importing': 'Importing photo…',
  'new.badFile': 'That file could not be read as an image.',
  'new.needImage': 'Please choose or take a photo of your embroidery design.',
  'new.needName': 'Please enter a name for your design.',
  'new.saveFailed': 'Failed to save your design: {error}',
  'design.notFound': 'Design not found',
  'design.delete': 'Delete design',
  'design.deleted': 'Deleted "{name}"',
  'design.undo': 'Undo',
  'design.restoreFailed': 'Could not restore the design',
  'design.edit': 'Edit name and description',
  'design.name': 'Name',
  'design.saveFailed': 'Could not save: {error}',
  'design.original': 'Original',
  'design.pattern': 'Pattern',
  'design.editTab': 'Edit',
  'design.views': 'Design views',
  'design.fit': 'Fit to screen',
  'design.processing': 'Processing...',
  'design.generateFailed': 'Failed to create the pattern. Try again from Edit settings.',
  'design.width': 'Width',
  'design.maxColors': 'Max colors',
  'design.fabric': 'Fabric',
  'design.grayscale': 'Grayscale',
  'design.on': 'On',
  'design.off': 'Off',
  'design.stitchesN': '{n} stitches',
  'design.description': 'Description',
  'design.meta': '{w} × {h} stitches · {n} colors',
  'design.symbols': 'Symbols',
  'design.zoomIn': 'Zoom in',
  'design.zoomOut': 'Zoom out',
  'design.download': 'Download pattern',
  'design.patternFile': '{name} pattern',
  'edit.summary': '{w} × {h} stitches · {n} colors · {size}',
  'edit.width': 'Width in stitches',
  'edit.widthHint': 'More stitches give more detail and a larger piece',
  'edit.maxColors': 'Max thread colors',
  'edit.maxColorsHint': 'Fewer colors are easier to stitch',
  'edit.fabric': 'Fabric',
  'edit.fabricHint': 'Aida count: stitches per inch. Sets the finished size.',
  'edit.grayscale': 'Grayscale',
  'edit.grayscaleHint': 'Convert to black and white',
  'edit.preview': 'Preview',
  'edit.confirmReset': 'Saving a new pattern replaces your hand edits and resets your stitching progress. Continue?',
  'crop.title': 'Crop and rotate',
  'crop.free': 'Free',
  'crop.reset': 'Reset',
  'crop.rotate': 'Rotate',
  'print.open': 'Print',
  'print.print': 'Print or save as PDF',
  'print.colour': 'Colour',
  'print.size': '{w} × {h} stitches',
  'print.fabric': 'Aida {count}: {w} × {h} cm',
  'print.strands': '{n} strands, full cross stitch',
  'print.pages': '{n} chart pages',
  'print.symbol': 'Symbol',
  'print.name': 'Name',
  'print.stitches': 'Stitches',
  'print.skeins': 'Skeins',
  'print.skeinNote': 'Skein counts are estimates for full cross stitches, including some extra for tails.',
  'print.pageOf': 'page {n} of {total}',
  'print.range': 'columns {c1}–{c2}, rows {r1}–{r2}',
  'legend.skeins': '≈ {n} skeins',
  'legend.title': 'Thread colors ({n})',
  'legend.stitches': '{n} stitches',
  'legend.swap': 'Swap thread',
  'picker.search': 'Search by number or name',
  'picker.swap': 'Replace DMC {id} with',
  'picker.add': 'Add a thread',
  'paint.edit': 'Edit stitches',
  'paint.done': 'Done',
  'paint.hint': 'Pick a thread below, then click or drag on the chart to paint stitches.',
  'paint.addThread': 'Add thread',
  'paint.saving': 'Saving…',
  'stitch.start': 'Stitch',
  'stitch.hint': 'Tap or drag over stitches you have sewn to tick them off. Tap a thread below to highlight it.',
  'stitch.progress': '{percent} stitched',
  'legend.done': '{done} of {total} done',
  'settings.stats': 'Your stats',
  'settings.designs': 'Designs',
  'settings.patterns': 'Patterns',
  'settings.pending': 'Pending',
  'settings.language': 'Language',
  'settings.languageAuto': 'Automatic',
  'settings.backup': 'Backup',
  'settings.backupHint':
    'Your designs are stored only in this browser, on this device. Export a backup file to keep them safe or to move them to another device.',
  'settings.export': 'Export all designs',
  'settings.import': 'Import backup',
  'settings.exportFailed': 'Could not export: {error}',
  'settings.imported': 'Imported {n} designs.',
  'settings.importedSkipped': 'Imported {n} designs. {skipped} were already here.',
  'settings.importFailed': 'Could not import the file: {error}',
  'settings.storage': 'Storage',
  'settings.used': '{size} MB used on this device',
  'settings.notPersisted':
    'The browser may delete your designs if the device runs low on space. Install the app, or export a backup now and then.',
  'settings.iosHint':
    'On iPhone and iPad, Safari deletes data from websites you haven’t used for 7 days. Add Brodera to your Home Screen to keep your designs.',
  'settings.about':
    'Brodera is free and open source. DMC is a trademark of DMC; Brodera is not affiliated with DMC. Thread colours on screen are approximations.',
} as const;

export type Key = keyof typeof en;

const da: Record<Key, string> = {
  'tab.collection': 'Samling',
  'tab.new': 'Nyt design',
  'tab.settings': 'Indstillinger',
  'common.back': 'Tilbage',
  'common.cancel': 'Annuller',
  'common.save': 'Gem',
  'common.goBack': 'Gå tilbage',
  'common.tryAgain': 'Prøv igen',
  'common.notFound': 'Siden findes ikke.',
  'common.toCollection': 'Gå til din samling',
  'collection.loading': 'Henter designs...',
  'collection.loadError': 'Kunne ikke hente dine designs',
  'collection.empty': 'Ingen designs endnu',
  'collection.emptyHint': 'Tilføj dit første broderimønster under',
  'collection.patternReady': 'Mønster klar',
  'collection.notProcessed': 'Ikke behandlet endnu',
  'new.image': 'Billede',
  'new.library': 'Vælg fra billeder',
  'new.camera': 'Tag billede',
  'new.removeImage': 'Fjern billede',
  'new.details': 'Detaljer',
  'new.name': 'Navn *',
  'new.namePlaceholder': 'fx Rosemønster',
  'new.description': 'Beskrivelse (valgfri)',
  'new.descriptionPlaceholder': 'Noter om dit design...',
  'new.save': 'Gem design',
  'new.importing': 'Importerer billede…',
  'new.badFile': 'Filen kunne ikke læses som et billede.',
  'new.needImage': 'Vælg eller tag et billede af dit broderidesign.',
  'new.needName': 'Giv dit design et navn.',
  'new.saveFailed': 'Kunne ikke gemme dit design: {error}',
  'design.notFound': 'Designet findes ikke',
  'design.delete': 'Slet design',
  'design.deleted': 'Slettede "{name}"',
  'design.undo': 'Fortryd',
  'design.restoreFailed': 'Kunne ikke gendanne designet',
  'design.edit': 'Rediger navn og beskrivelse',
  'design.name': 'Navn',
  'design.saveFailed': 'Kunne ikke gemme: {error}',
  'design.original': 'Original',
  'design.pattern': 'Mønster',
  'design.editTab': 'Rediger',
  'design.views': 'Visninger',
  'design.fit': 'Tilpas til skærmen',
  'design.processing': 'Behandler...',
  'design.generateFailed': 'Kunne ikke lave mønsteret. Prøv igen fra Rediger indstillinger.',
  'design.width': 'Bredde',
  'design.maxColors': 'Maks. farver',
  'design.fabric': 'Stof',
  'design.grayscale': 'Gråtoner',
  'design.on': 'Til',
  'design.off': 'Fra',
  'design.stitchesN': '{n} sting',
  'design.description': 'Beskrivelse',
  'design.meta': '{w} × {h} sting · {n} farver',
  'design.symbols': 'Symboler',
  'design.zoomIn': 'Zoom ind',
  'design.zoomOut': 'Zoom ud',
  'design.download': 'Hent mønster',
  'design.patternFile': '{name} mønster',
  'edit.summary': '{w} × {h} sting · {n} farver · {size}',
  'edit.width': 'Bredde i sting',
  'edit.widthHint': 'Flere sting giver flere detaljer og et større broderi',
  'edit.maxColors': 'Maks. antal garnfarver',
  'edit.maxColorsHint': 'Færre farver er nemmere at brodere',
  'edit.fabric': 'Stof',
  'edit.fabricHint': 'Aida-tælling: sting pr. tomme. Bestemmer den færdige størrelse.',
  'edit.grayscale': 'Gråtoner',
  'edit.grayscaleHint': 'Lav billedet sort-hvidt',
  'edit.preview': 'Eksempel',
  'edit.confirmReset': 'Et nyt mønster erstatter dine egne rettelser og nulstiller dine afkrydsede sting. Fortsæt?',
  'crop.title': 'Beskær og drej',
  'crop.free': 'Fri',
  'crop.reset': 'Nulstil',
  'crop.rotate': 'Drej',
  'print.open': 'Udskriv',
  'print.print': 'Udskriv eller gem som PDF',
  'print.colour': 'Farver',
  'print.size': '{w} × {h} sting',
  'print.fabric': 'Aida {count}: {w} × {h} cm',
  'print.strands': '{n} tråde, hele korssting',
  'print.pages': '{n} mønstersider',
  'print.symbol': 'Symbol',
  'print.name': 'Navn',
  'print.stitches': 'Sting',
  'print.skeins': 'Fed',
  'print.skeinNote': 'Antal fed er et skøn for hele korssting, inklusive lidt ekstra til ender.',
  'print.pageOf': 'side {n} af {total}',
  'print.range': 'kolonne {c1}–{c2}, række {r1}–{r2}',
  'legend.skeins': '≈ {n} fed',
  'legend.title': 'Garnfarver ({n})',
  'legend.stitches': '{n} sting',
  'legend.swap': 'Skift garn',
  'picker.search': 'Søg på nummer eller navn',
  'picker.swap': 'Erstat DMC {id} med',
  'picker.add': 'Tilføj garn',
  'paint.edit': 'Rediger sting',
  'paint.done': 'Færdig',
  'paint.hint': 'Vælg et garn herunder, og klik eller træk på mønsteret for at male sting.',
  'paint.addThread': 'Tilføj garn',
  'paint.saving': 'Gemmer…',
  'stitch.start': 'Broder',
  'stitch.hint':
    'Tryk eller træk hen over de sting, du har syet, for at krydse dem af. Tryk på et garn herunder for at fremhæve det.',
  'stitch.progress': '{percent} broderet',
  'legend.done': '{done} af {total} færdige',
  'settings.stats': 'Din statistik',
  'settings.designs': 'Designs',
  'settings.patterns': 'Mønstre',
  'settings.pending': 'Venter',
  'settings.language': 'Sprog',
  'settings.languageAuto': 'Automatisk',
  'settings.backup': 'Backup',
  'settings.backupHint':
    'Dine designs gemmes kun i denne browser på denne enhed. Eksporter en backupfil for at passe på dem eller flytte dem til en anden enhed.',
  'settings.export': 'Eksporter alle designs',
  'settings.import': 'Importer backup',
  'settings.exportFailed': 'Kunne ikke eksportere: {error}',
  'settings.imported': '{n} designs importeret.',
  'settings.importedSkipped': '{n} designs importeret. {skipped} fandtes allerede.',
  'settings.importFailed': 'Kunne ikke importere filen: {error}',
  'settings.storage': 'Lagerplads',
  'settings.used': '{size} MB brugt på denne enhed',
  'settings.notPersisted':
    'Browseren kan slette dine designs, hvis enheden løber tør for plads. Installer appen, eller eksporter en backup en gang imellem.',
  'settings.iosHint':
    'På iPhone og iPad sletter Safari data fra websites, du ikke har brugt i 7 dage. Føj Brodera til hjemmeskærmen for at beholde dine designs.',
  'settings.about':
    'Brodera er gratis og open source. DMC er et varemærke tilhørende DMC; Brodera har ingen tilknytning til DMC. Trådfarverne på skærmen er tilnærmelser.',
};

export const LOCALES = { en: 'English', da: 'Dansk' } as const;
export type Locale = keyof typeof LOCALES;
const DICTS: Record<Locale, Record<Key, string>> = { en, da };

const STORAGE_KEY = 'brodera/locale';
export const LOCALE_CHANGE = 'localechange';

function detect(): Locale {
  const saved = globalThis.localStorage?.getItem(STORAGE_KEY);
  if (saved && saved in LOCALES) return saved as Locale;
  const langs = globalThis.navigator?.languages ?? [];
  for (const l of langs) {
    const base = l.slice(0, 2).toLowerCase();
    if (base in LOCALES) return base as Locale;
    if (base === 'nb' || base === 'nn' || base === 'no') return 'da';
  }
  return 'en';
}

let current: Locale = detect();

export const getLocale = () => current;
export const getLocalePreference = (): Locale | 'auto' =>
  (globalThis.localStorage?.getItem(STORAGE_KEY) as Locale | null) ?? 'auto';

export function setLocale(pref: Locale | 'auto') {
  if (pref === 'auto') localStorage.removeItem(STORAGE_KEY);
  else localStorage.setItem(STORAGE_KEY, pref);
  current = detect();
  document.documentElement.lang = current;
  window.dispatchEvent(new Event(LOCALE_CHANGE));
}

export function t(key: Key, params: Record<string, string | number> = {}): string {
  const text = DICTS[current][key] ?? en[key];
  return text.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m));
}

/** Locale-aware number formatting (Danish uses a decimal comma). */
export function formatNumber(n: number, digits = 0): string {
  return n.toLocaleString(current, { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString(current);
}

export const _testing = { en, da, setCurrent: (l: Locale) => (current = l) };
