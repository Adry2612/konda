export const GLOSSARY_CATALOG_VERSION = "2026-11-07.1";

/**
 * Marcas y nombres propios que nunca se anotan aunque contengan una palabra
 * del catálogo. Se comparan normalizados (minúsculas y sin acentos).
 */
export const GLOSSARY_PROTECTED_PHRASES: readonly string[] = [
  "coca-cola",
  "coca cola",
];

export type GlossaryEntryType = "vocabulary" | "technique";

export type GlossaryCategory =
  | "prep"
  | "cut"
  | "heat"
  | "texture"
  | "seasoning";

export type GlossaryVideo = {
  provider: "youtube";
  id: string;
  title: { es: string; en: string };
  author: string;
  startSeconds?: number;
  endSeconds?: number;
};

export type GlossaryEntry = {
  id: string;
  type: GlossaryEntryType;
  term: { es: string; en: string };
  aliases: { es: string[]; en: string[] };
  definition: { es: string; en: string };
  category: GlossaryCategory;
  video?: GlossaryVideo;
};

/**
 * Catálogo curado del lexicón culinario. Vive en el código para que sea
 * revisable, tipado y esté disponible sin red ni clave de IA.
 */
export const GLOSSARY_ENTRIES: readonly GlossaryEntry[] = [
  {
    id: "mise-en-place",
    type: "vocabulary",
    category: "prep",
    term: { es: "mise en place", en: "mise en place" },
    aliases: { es: [], en: [] },
    definition: {
      es: "Preparación previa en la que se pesan, cortan y ordenan todos los ingredientes antes de encender el fuego.",
      en: "Advance preparation in which every ingredient is weighed, cut and arranged before cooking starts.",
    },
  },
  {
    id: "juliana",
    type: "technique",
    category: "cut",
    term: { es: "juliana", en: "julienne" },
    aliases: {
      es: ["julianas", "corte en juliana"],
      en: ["julienne cut"],
    },
    definition: {
      es: "Corte en tiras finas y alargadas, de unos 4 cm de largo y 2 mm de grosor.",
      en: "Cut into thin, elongated strips about 4 cm long and 2 mm thick.",
    },
    video: {
      provider: "youtube",
      id: "pqiZ9On4l5s",
      title: {
        es: "Cortar en juliana",
        en: "How to julienne",
      },
      author: "French Cooking Academy",
      startSeconds: 113,
      endSeconds: 191,
    },
  },
  {
    id: "brunoise",
    type: "technique",
    category: "cut",
    term: { es: "brunoise", en: "brunoise" },
    aliases: { es: [], en: [] },
    definition: {
      es: "Corte en dados muy pequeños, de unos 2 mm de lado, para salsas y rellenos.",
      en: "Very fine dice of about 2 mm per side, used for sauces and fillings.",
    },
    video: {
      provider: "youtube",
      id: "PemR7OvwilM",
      title: {
        es: "Corte brunoise",
        en: "Brunoise cut",
      },
      author: "French Cooking Academy",
      startSeconds: 15,
      endSeconds: 210,
    },
  },
  {
    id: "chiffonade",
    type: "technique",
    category: "cut",
    term: { es: "chiffonade", en: "chiffonade" },
    aliases: { es: ["chifonada"], en: [] },
    definition: {
      es: "Corte de hojas en tiras muy finas, enrollándolas primero en un cigarro.",
      en: "Cutting leaves into very thin ribbons, rolling them into a tight cylinder first.",
    },
    video: {
      provider: "youtube",
      id: "pqiZ9On4l5s",
      title: {
        es: "Cortar en chiffonade",
        en: "How to chiffonade",
      },
      author: "French Cooking Academy",
      startSeconds: 46,
      endSeconds: 111,
    },
  },
  {
    id: "sofrito",
    type: "vocabulary",
    category: "prep",
    term: { es: "sofrito", en: "sofrito" },
    aliases: { es: ["sofreír", "sofreído"], en: ["soffritto"] },
    definition: {
      es: "Base de cebolla, ajo y tomate pochados lentamente en aceite que da fundamento a guisos y salsas.",
      en: "A slowly stewed base of onion, garlic and tomato in oil that underpins stews and sauces.",
    },
  },
  {
    id: "rehogar",
    type: "technique",
    category: "heat",
    term: { es: "rehogar", en: "gentle sauté" },
    aliases: {
      es: ["rehogado", "rehoga", "rehogada"],
      en: ["gentle saute", "gentle sauteed"],
    },
    definition: {
      es: "Cocinar un alimento en grasa suave, sin que tome color, para que suelte jugos y se ablande.",
      en: "Cook food gently in fat without browning so it releases juices and softens.",
    },
  },
  {
    id: "pochar",
    type: "technique",
    category: "heat",
    term: { es: "pochar", en: "sweat slowly" },
    aliases: {
      es: ["pochado", "pocha", "pochada"],
      en: ["slow sweat", "sweat slowly"],
    },
    definition: {
      es: "Cocinar a fuego muy bajo y con tapa hasta que el alimento se vuelva tierno y translúcido.",
      en: "Cook over very low heat with a lid until the food turns tender and translucent.",
    },
  },
  {
    id: "saltear",
    type: "technique",
    category: "heat",
    term: { es: "saltear", en: "sauté" },
    aliases: {
      es: ["salteado", "salteo", "saltea", "salteada", "salteados"],
      en: ["saute", "sauteed", "sautéed", "sautéing", "sauteing"],
    },
    definition: {
      es: "Cocinar a fuego alto con poca grasa y movimiento constante para dorar sin cocer de más.",
      en: "Cook over high heat with little fat, tossing constantly, to brown without overcooking.",
    },
    video: {
      provider: "youtube",
      id: "lZfixipnWcA",
      title: {
        es: "Saltear",
        en: "How to sauté",
      },
      author: "avozmechef",
      startSeconds: 526,
      endSeconds: 553,
    },
  },
  {
    id: "confitar",
    type: "technique",
    category: "heat",
    term: { es: "confitar", en: "confit" },
    aliases: {
      es: ["confitado", "confita", "confitada"],
      en: ["confited", "confiting"],
    },
    definition: {
      es: "Cocinar un alimento sumergido en grasa a temperatura baja y constante hasta que quede tierno.",
      en: "Cook food submerged in fat at a low, steady temperature until tender.",
    },
  },
  {
    id: "desglasar",
    type: "technique",
    category: "heat",
    term: { es: "desglasar", en: "deglaze" },
    aliases: {
      es: ["desglasado", "desglasa", "deglasar"],
      en: ["deglazing", "deglazed"],
    },
    definition: {
      es: "Añadir líquido a una sartén caliente y raspar el fondo para incorporar los jugos caramelizados a la salsa.",
      en: "Add liquid to a hot pan and scrape the bottom to dissolve caramelized juices into the sauce.",
    },
    video: {
      provider: "youtube",
      id: "9CP8LxAkh2w",
      title: {
        es: "Desglasar una sartén",
        en: "How to deglaze a pan",
      },
      author: "avozmechef",
      startSeconds: 60,
      endSeconds: 91,
    },
  },
  {
    id: "reducir",
    type: "technique",
    category: "heat",
    term: { es: "reducir", en: "reduce" },
    aliases: {
      es: ["reducción", "reduce", "reducido", "reducida"],
      en: ["reduction", "reduced", "reducing"],
    },
    definition: {
      es: "Hervir un líquido a fuego vivo para evaporar agua y concentrar su sabor y su textura.",
      en: "Boil a liquid over high heat to evaporate water and concentrate its flavour and texture.",
    },
    video: {
      provider: "youtube",
      id: "3KpSOYeBq14",
      title: {
        es: "Reducir una salsa",
        en: "How to reduce a sauce",
      },
      author: "avozmechef",
      startSeconds: 120,
      endSeconds: 207,
    },
  },
  {
    id: "emulsionar",
    type: "technique",
    category: "texture",
    term: { es: "emulsionar", en: "emulsify" },
    aliases: {
      es: ["emulsión", "emulsionado", "emulsiona"],
      en: ["emulsion", "emulsified", "emulsifying"],
    },
    definition: {
      es: "Unir dos líquidos que no se mezclan, como aceite y agua, batiendo hasta obtener una mezcla estable.",
      en: "Combine two liquids that do not mix, such as oil and water, by whisking until stable.",
    },
    video: {
      provider: "youtube",
      id: "a9CsQj8DzZg",
      title: {
        es: "Emulsionar una salsa",
        en: "How to emulsify a sauce",
      },
      author: "avozmechef",
      startSeconds: 21,
      endSeconds: 104,
    },
  },
  {
    id: "ligar",
    type: "technique",
    category: "texture",
    term: { es: "ligar", en: "thicken" },
    aliases: {
      es: ["ligado", "liga", "ligadura", "ligada"],
      en: ["thickening", "thickened", "bind"],
    },
    definition: {
      es: "Dar cuerpo a una salsa o un guiso con harina, yema, nata o una reducción.",
      en: "Give body to a sauce or stew with flour, yolk, cream or a reduction.",
    },
  },
  {
    id: "montar",
    type: "technique",
    category: "texture",
    term: { es: "montar", en: "whip" },
    aliases: {
      es: ["montado", "monta", "montaje", "montada"],
      en: ["whipping", "whipped"],
    },
    definition: {
      es: "Batir nata o claras hasta que ganen aire y volumen, o incorporar mantequilla a una salsa al final.",
      en: "Whip cream or egg whites until airy and voluminous, or finish a sauce with butter.",
    },
  },
  {
    id: "blanquear",
    type: "technique",
    category: "heat",
    term: { es: "blanquear", en: "blanch" },
    aliases: {
      es: ["blanqueado", "blanquea", "blanqueada"],
      en: ["blanching", "blanched"],
    },
    definition: {
      es: "Hervir brevemente un alimento y pasarlo a agua fría para fijar el color y retirar impurezas.",
      en: "Briefly boil food and plunge it into cold water to set colour and remove impurities.",
    },
    video: {
      provider: "youtube",
      id: "lZfixipnWcA",
      title: {
        es: "Blanquear verduras",
        en: "How to blanch vegetables",
      },
      author: "avozmechef",
      startSeconds: 486,
      endSeconds: 516,
    },
  },
  {
    id: "escaldar",
    type: "technique",
    category: "heat",
    term: { es: "escaldar", en: "scald" },
    aliases: {
      es: ["escaldado", "escalda", "escaldada"],
      en: ["scalding", "scalded"],
    },
    definition: {
      es: "Sumergir un alimento en agua hirviendo unos segundos para limpiarlo, pelarlo o ablandarlo.",
      en: "Dip food in boiling water for a few seconds to clean, peel or soften it.",
    },
  },
  {
    id: "templar",
    type: "technique",
    category: "heat",
    term: { es: "templar", en: "temper" },
    aliases: {
      es: ["templado", "templa", "templada"],
      en: ["tempering", "tempered"],
    },
    definition: {
      es: "Atemperar un ingrediente frío o caliente hasta acercarlo a la temperatura ambiente antes de mezclarlo.",
      en: "Bring a cold or hot ingredient close to room temperature before mixing it.",
    },
  },
  {
    id: "atemperar",
    type: "technique",
    category: "prep",
    term: { es: "atemperar", en: "bring to temperature" },
    aliases: {
      es: ["atemperado", "atempera", "atemperada"],
      en: ["bring to room temperature"],
    },
    definition: {
      es: "Dejar que un alimento o una masa alcance la temperatura adecuada antes de trabajarlo.",
      en: "Let food or dough reach the right temperature before working with it.",
    },
  },
  {
    id: "marinar",
    type: "technique",
    category: "prep",
    term: { es: "marinar", en: "marinate" },
    aliases: {
      es: ["marinado", "marinada", "marina"],
      en: ["marinade", "marinated", "marinating"],
    },
    definition: {
      es: "Dejar un alimento en un líquido aromático para aportarle sabor y ablandarlo antes de cocinarlo.",
      en: "Rest food in an aromatic liquid to season and tenderize it before cooking.",
    },
  },
  {
    id: "macerar",
    type: "technique",
    category: "prep",
    term: { es: "macerar", en: "macerate" },
    aliases: {
      es: ["macerado", "maceración", "macera"],
      en: ["maceration", "macerated", "macerating"],
    },
    definition: {
      es: "Dejar fruta o verdura en azúcar, sal o líquido para que suelte jugo y concentre sabor.",
      en: "Rest fruit or vegetables in sugar, salt or liquid so they release juice and concentrate flavour.",
    },
  },
  {
    id: "infusionar",
    type: "technique",
    category: "prep",
    term: { es: "infusionar", en: "infuse" },
    aliases: {
      es: ["infusión", "infusionado", "infusiona"],
      en: ["infusion", "infused", "infusing"],
    },
    definition: {
      es: "Extraer aroma y sabor de un ingrediente sumergiéndolo en líquido caliente sin que hierva.",
      en: "Extract aroma and flavour by steeping an ingredient in hot liquid without boiling.",
    },
  },
  {
    id: "fermentar",
    type: "technique",
    category: "prep",
    term: { es: "fermentar", en: "ferment" },
    aliases: {
      es: ["fermentación", "fermentado", "fermenta"],
      en: ["fermentation", "fermented", "fermenting"],
    },
    definition: {
      es: "Dejar actuar microorganismos sobre un alimento para transformar su sabor, textura o conservación.",
      en: "Let microorganisms transform a food's flavour, texture or shelf life.",
    },
  },
  {
    id: "reposar",
    type: "technique",
    category: "prep",
    term: { es: "reposar", en: "rest" },
    aliases: {
      es: ["reposo", "reposado", "reposa"],
      en: ["resting", "rested"],
    },
    definition: {
      es: "Dejar un alimento o una masa en reposo para que se asiente, se enfríe o gane textura.",
      en: "Leave food or dough undisturbed so it settles, cools or improves in texture.",
    },
  },
  {
    id: "gratinar",
    type: "technique",
    category: "heat",
    term: { es: "gratinar", en: "gratinate" },
    aliases: {
      es: ["gratinado", "gratina", "gratinada"],
      en: ["gratin", "gratinated", "gratinée"],
    },
    definition: {
      es: "Dorar la superficie de un plato con calor intenso, a menudo con queso o pan rallado.",
      en: "Brown the surface of a dish under intense heat, often with cheese or breadcrumbs.",
    },
  },
  {
    id: "napar",
    type: "technique",
    category: "texture",
    term: { es: "napar", en: "coat" },
    aliases: {
      es: ["napado", "napa", "napada"],
      en: ["nappé", "napped"],
    },
    definition: {
      es: "Cubrir un alimento con una salsa espesa que se adhiere y lo envuelve por completo.",
      en: "Cover food with a thick sauce that clings to and envelops it completely.",
    },
  },
  {
    id: "bano-maria",
    type: "vocabulary",
    category: "heat",
    term: { es: "baño maría", en: "bain-marie" },
    aliases: {
      es: ["baño de maría", "al baño maría"],
      en: ["water bath", "double boiler"],
    },
    definition: {
      es: "Cocinar o fundir un alimento dentro de un recipiente colocado sobre agua caliente, sin contacto directo con el fuego.",
      en: "Cook or melt food in a bowl set over hot water, without direct contact with the heat.",
    },
  },
  {
    id: "punto-de-humo",
    type: "vocabulary",
    category: "heat",
    term: { es: "punto de humo", en: "smoke point" },
    aliases: {
      es: ["punto de humeo"],
      en: ["smoking point"],
    },
    definition: {
      es: "Temperatura a la que un aceite o una grasa empieza a humear y a degradarse.",
      en: "The temperature at which an oil or fat begins to smoke and break down.",
    },
  },
  {
    id: "punto-de-nieve",
    type: "vocabulary",
    category: "texture",
    term: { es: "punto de nieve", en: "stiff peaks" },
    aliases: {
      es: ["a punto de nieve"],
      en: ["soft peaks", "peak stage"],
    },
    definition: {
      es: "Estado de las claras batidas cuando forman picos firmes que no se caen al levantar el batidor.",
      en: "The stage of whipped egg whites when they hold firm peaks that do not fall.",
    },
  },
  {
    id: "al-dente",
    type: "vocabulary",
    category: "texture",
    term: { es: "al dente", en: "al dente" },
    aliases: { es: ["aldente"], en: ["firm to the bite"] },
    definition: {
      es: "Punto de cocción de la pasta o la verdura en el que ofrece resistencia al morderla sin quedar cruda.",
      en: "The cooking stage of pasta or vegetables that resists the bite without being raw.",
    },
  },
  {
    id: "sudar",
    type: "technique",
    category: "heat",
    term: { es: "sudar", en: "sweat" },
    aliases: {
      es: ["sudado", "suda", "sudada"],
      en: ["sweated", "sweating"],
    },
    definition: {
      es: "Cocinar un alimento tapado y a fuego suave para que suelte su propio jugo sin dorarse.",
      en: "Cook food covered over low heat so it releases its own juices without browning.",
    },
  },
  {
    id: "caramelizar",
    type: "technique",
    category: "heat",
    term: { es: "caramelizar", en: "caramelize" },
    aliases: {
      es: ["caramelizado", "caramelo", "carameliza"],
      en: [
        "caramelized",
        "caramelizing",
        "caramelisation",
        "caramelization",
      ],
    },
    definition: {
      es: "Calentar azúcar hasta que se funda y tome color, o dorar un alimento con azúcar en su superficie.",
      en: "Heat sugar until it melts and colours, or brown food with sugar on its surface.",
    },
    video: {
      provider: "youtube",
      id: "lZfixipnWcA",
      title: {
        es: "Caramelizar",
        en: "How to caramelize",
      },
      author: "avozmechef",
      startSeconds: 104,
      endSeconds: 140,
    },
  },
  {
    id: "flambear",
    type: "technique",
    category: "heat",
    term: { es: "flambear", en: "flambé" },
    aliases: {
      es: ["flambeado", "flambea", "flambé"],
      en: ["flambe", "flambeed", "flambéed"],
    },
    definition: {
      es: "Prender fuego a un licor añadido a la sartén para quemar el alcohol y concentrar el aroma.",
      en: "Ignite a spirit added to the pan to burn off the alcohol and concentrate the aroma.",
    },
    video: {
      provider: "youtube",
      id: "vF_zZssIl8w",
      title: {
        es: "Flambear",
        en: "How to flambé",
      },
      author: "French Cooking Academy",
      startSeconds: 408,
      endSeconds: 445,
    },
  },
  {
    id: "desespumar",
    type: "technique",
    category: "prep",
    term: { es: "desespumar", en: "skim" },
    aliases: {
      es: ["desespumado", "desespuma", "espumar"],
      en: ["skimming", "skimmed"],
    },
    definition: {
      es: "Retirar con una espumadera la espuma o las impurezas que suben a la superficie de un caldo.",
      en: "Remove with a skimmer the foam or impurities that rise to the surface of a stock.",
    },
  },
  {
    id: "colar",
    type: "technique",
    category: "prep",
    term: { es: "colar", en: "strain" },
    aliases: {
      es: ["colado", "colada", "coladura", "cuela", "cuelan"],
      en: ["straining", "strained", "sieve"],
    },
    definition: {
      es: "Pasar un líquido por un colador o una muselina para separar los sólidos.",
      en: "Pass a liquid through a sieve or muslin to separate out the solids.",
    },
  },
  {
    id: "tamizar",
    type: "technique",
    category: "prep",
    term: { es: "tamizar", en: "sift" },
    aliases: {
      es: ["tamizado", "tamiza", "cerner"],
      en: ["sifting", "sifted"],
    },
    definition: {
      es: "Pasar harina o azúcar por un tamiz para airearla y evitar grumos.",
      en: "Pass flour or sugar through a sieve to aerate it and remove lumps.",
    },
  },
  {
    id: "fondear",
    type: "technique",
    category: "prep",
    term: { es: "fondear", en: "coat the pan base" },
    aliases: {
      es: ["fondeado", "fondea", "fondeada"],
      en: ["pan base"],
    },
    definition: {
      es: "Cubrir el fondo de una sartén con un poco de grasa y repartirla antes de empezar a cocinar.",
      en: "Coat the base of a pan with a little fat and spread it before cooking.",
    },
  },
  {
    id: "refrescar",
    type: "technique",
    category: "prep",
    term: { es: "refrescar", en: "refresh" },
    aliases: {
      es: ["refrescado", "refresca", "refrescar en agua fría"],
      en: ["refreshing", "refreshed", "shock"],
    },
    definition: {
      es: "Pasar un alimento cocido por agua fría o con hielo para cortar la cocción de inmediato.",
      en: "Plunge cooked food into cold water or ice to stop the cooking at once.",
    },
  },
  {
    id: "mirepoix",
    type: "vocabulary",
    category: "prep",
    term: { es: "mirepoix", en: "mirepoix" },
    aliases: { es: ["mirapoix"], en: ["mirapoix"] },
    definition: {
      es: "Mezcla de cebolla, zanahoria y apio cortados en dados que sirve de base aromática para guisos y salsas.",
      en: "A mixture of onion, carrot and celery cut into dice, used as an aromatic base for stews and sauces.",
    },
  },
  {
    id: "macedonia",
    type: "technique",
    category: "cut",
    term: { es: "macedonia", en: "macédoine" },
    aliases: { es: ["macedoine"], en: ["macedonia"] },
    definition: {
      es: "Corte en dados de aproximadamente 1 cm de lado, mayor que la brunoise y habitual en guarniciones.",
      en: "A dice of about 1 cm per side, larger than brunoise and common in garnishes.",
    },
  },
  {
    id: "batonnet",
    type: "technique",
    category: "cut",
    term: { es: "batonnet", en: "batonnet" },
    aliases: { es: ["batonete"], en: ["batonnet cut"] },
    definition: {
      es: "Corte en bastones de 6 mm de lado y 5 a 6 cm de largo, intermedio entre la juliana y el bastón grueso.",
      en: "A cut into 6 mm thick sticks, 5 to 6 cm long, between julienne and thick batons.",
    },
  },
  {
    id: "tourne",
    type: "technique",
    category: "cut",
    term: { es: "tourné", en: "tourné" },
    aliases: { es: ["tourne", "torneado"], en: ["tourne"] },
    definition: {
      es: "Corte en forma de barril de siete caras, con extremos planos, usado para guarniciones torneadas.",
      en: "A seven-sided barrel cut with flat ends, used for turned garnishes.",
    },
  },
  {
    id: "paysanne",
    type: "technique",
    category: "cut",
    term: { es: "paysanne", en: "paysanne" },
    aliases: { es: ["paisana"], en: ["paysanne cut"] },
    definition: {
      es: "Corte en láminas finas de aproximadamente 1 mm de grosor, a menudo con formas geométricas simples.",
      en: "A cut into thin slices about 1 mm thick, often in simple geometric shapes.",
    },
  },
];
