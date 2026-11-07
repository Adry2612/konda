export type FrontmatterValue = string | string[];

export type Frontmatter = Record<string, FrontmatterValue>;

export type FrontmatterResult = {
  values: Frontmatter;
  body: string;
  malformed: boolean;
};

const DELIMITER = /^---\s*$/;
const KEY_VALUE = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/;
const LIST_ITEM = /^\s*-\s+(.*)$/;

function unquote(raw: string): string {
  const value = raw.trim();

  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'");
  }

  return value.replace(/\s+#.*$/, "").trim();
}

/**
 * Lee el subconjunto de YAML que usa un recetario: pares `clave: valor`,
 * cadenas entre comillas y listas de guiones. Cualquier otra línea se ignora
 * para no perder el resto del bloque.
 */
export function parseFrontmatter(source: string): FrontmatterResult {
  const text = source.replace(/\r\n?/g, "\n");
  const lines = text.split("\n");

  if (!DELIMITER.test((lines[0] ?? "").trim())) {
    return { values: {}, body: text, malformed: false };
  }

  let end = -1;

  for (let index = 1; index < lines.length; index += 1) {
    if (DELIMITER.test(lines[index].trim())) {
      end = index;
      break;
    }
  }

  if (end === -1) {
    return { values: {}, body: text, malformed: true };
  }

  const values: Frontmatter = {};

  for (let index = 1; index < end; index += 1) {
    const line = lines[index];

    if (!line.trim() || line.trim().startsWith("#")) {
      continue;
    }

    const match = KEY_VALUE.exec(line);

    if (!match) {
      continue;
    }

    const key = match[1].toLowerCase();
    const raw = match[2].trim();

    if (raw === "") {
      const list: string[] = [];
      let cursor = index + 1;

      while (cursor < end) {
        const item = LIST_ITEM.exec(lines[cursor]);

        if (!item) {
          break;
        }

        const value = unquote(item[1]);

        if (value) {
          list.push(value);
        }

        cursor += 1;
      }

      if (list.length > 0) {
        values[key] = list;
        index = cursor - 1;
      } else {
        values[key] = "";
      }

      continue;
    }

    values[key] = unquote(raw);
  }

  return {
    values,
    body: lines.slice(end + 1).join("\n").replace(/^\n+/, ""),
    malformed: false,
  };
}

/** Devuelve el primer valor de texto de una clave del frontmatter. */
export function frontmatterString(
  frontmatter: Frontmatter,
  key: string,
): string | null {
  const value = frontmatter[key.toLowerCase()];

  if (typeof value === "string") {
    return value.trim() || null;
  }

  if (Array.isArray(value)) {
    return value.find((item) => item.trim().length > 0) ?? null;
  }

  return null;
}

/** Extrae el bloque de frontmatter inicial sin interpretarlo, si existe. */
export function leadingFrontmatter(source: string): string | null {
  const text = source.replace(/\r\n?/g, "\n");
  const lines = text.split("\n");

  if (!DELIMITER.test((lines[0] ?? "").trim())) {
    return null;
  }

  for (let index = 1; index < lines.length; index += 1) {
    if (DELIMITER.test(lines[index].trim())) {
      return lines.slice(0, index + 1).join("\n");
    }
  }

  return null;
}
