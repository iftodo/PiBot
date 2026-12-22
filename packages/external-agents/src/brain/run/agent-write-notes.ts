// What an external agent is told when 心腹 handled one of its file changes outside its folders
// instead of letting it try (its sandbox would refuse the write), or refused one of its requests.
// Sent as the next prompt of the turn, like the note of a command 心腹 ran for it.

const RESULT_CHARS = 2_000;
const MAX_LISTED = 8;

const shown = (path: string) => (path.length > 1_000 ? `${path.slice(0, 1_000)}…` : path);

/** 心腹 wrote (or tried to write) the whole file for the agent. */
export function wroteForAgentNote(
  path: string,
  bytes: number,
  result: { text: string; isError?: boolean },
  language: "zh" | "en",
) {
  const detail =
    result.text.length > RESULT_CHARS ? `${result.text.slice(0, RESULT_CHARS)}…` : result.text;
  if (result.isError)
    return language === "zh"
      ? `[心腹] 你要写的文件在工作文件夹以外，你自己写不到那里，所以拒绝了你的那次写入；经 心腹 放行后，心腹 替你写入时没有成功。不要再自己写这个文件。\n文件：${shown(path)}\n结果：\n${detail}`
      : `[心腹] The file you asked to write is outside your work folder, which you cannot write to, so your write was refused. 心腹 allowed it, but its write for you did not succeed. Do not write this file again yourself.\nFile: ${shown(path)}\nResult:\n${detail}`;
  return language === "zh"
    ? `[心腹] 你要写的文件在工作文件夹以外，你自己写不到那里，所以拒绝了你的那次写入；经 心腹 放行后，心腹 已替你写好（${bytes} 字节）。不要再自己写这个文件，接着往下做。\n文件：${shown(path)}`
    : `[心腹] The file you asked to write is outside your work folder, which you cannot write to, so your write was refused. 心腹 allowed it and wrote it for you (${bytes} bytes). Do not write this file again yourself; carry on.\nFile: ${shown(path)}`;
}

/** 心腹的 own write for the agent was refused (the person declined its card, or policy). */
export function writeRefusedForAgentNote(path: string, language: "zh" | "en") {
  return language === "zh"
    ? `[心腹] 你要写的文件在工作文件夹以外，你自己写不到那里；心腹 替你写入的请求没有被允许，文件没有写。不要再试着写这个文件，换个做法或告诉用户需要什么。\n文件：${shown(path)}`
    : `[心腹] The file you asked to write is outside your work folder, which you cannot write to, and 心腹的 write for you was not allowed, so the file was not written. Do not try to write it again; take another approach or tell the user what you need.\nFile: ${shown(path)}`;
}

/** The agent asked to create a file that already exists outside its folders, without replacing. */
export function existsForAgentNote(path: string, language: "zh" | "en") {
  return language === "zh"
    ? `[心腹] 你要新建的文件在工作文件夹以外，而且已经存在；你没有要求覆盖，所以 心腹 没有替你写。需要覆盖就明确说要覆盖。\n文件：${shown(path)}`
    : `[心腹] The file you asked to create is outside your work folder and already exists; you did not ask to overwrite it, so 心腹 did not write it for you. Ask to overwrite it explicitly if that is what you need.\nFile: ${shown(path)}`;
}

/** A partial edit, delete or move outside the agent's folders: nobody can make it for the agent. */
export function outsideChangeNote(paths: readonly string[], language: "zh" | "en") {
  const listed = paths.slice(0, MAX_LISTED).map(shown).join("\n");
  return language === "zh"
    ? `[心腹] 这些文件在你的工作文件夹以外，你改不了它们（局部修改、删除和移动都不行），所以拒绝了你的那次修改。如果确实要改，请用户在 心腹 里把它所在的文件夹加为工作文件夹，然后再改。\n${listed}`
    : `[心腹] These files are outside your work folder, so you cannot change them (no partial edits, deletes or moves), and your change was refused. If it must be changed, ask the user to add its folder as a work folder in 心腹, then try again.\n${listed}`;
}

/** Refusals the person made on a card, as opposed to 心腹的 own rules. */
const PERSON_DECLINED = new Set(["denied", "declined", "permission_never", "user_stopped"]);
/** Limits nobody can lift from a card: protected places, privilege escalation. */
export function isAgentHardRefusal(reason: string) {
  return (
    reason === "outside_sandbox_strict" ||
    reason === "agent_isolation_required" ||
    /protected|privilege_escalation|cloud_metadata|pibot_local_service/.test(reason)
  );
}

/**
 * A request of the agent's that was refused without 心腹 doing it instead. Fixed words by kind
 * (the reason code itself is not shown to the agent), so it can take another way instead of
 * repeating the request or ending its turn.
 */
export function requestRefusedNote(reason: string, language: "zh" | "en") {
  // Nothing judged the request (its input could not be read, or the check itself failed): calling
  // that a rule refusal made an agent tell the user a folder was forbidden when it was not.
  if (reason === "authorization_failed")
    return language === "zh"
      ? "[心腹] 你刚才的请求没有执行：心腹 没能检查它，所以没有放行。这不是安全规则拒绝，也不说明那个文件或文件夹不能用。可以换一条更短、更直接的命令或单独的读写步骤再试一次；仍然不行就告诉用户 心腹 没能检查这一步。"
      : "[心腹] Your last request was not carried out: 心腹 could not check it, so it was not allowed. This is not a safety-rule refusal and does not mean that file or folder is off limits. You may try once more with a shorter, more direct command or a separate read or write step; if that also fails, tell the user 心腹 could not check this step.";
  if (reason === "outside_sandbox_strict")
    return language === "zh"
      ? "[心腹] 严格安全隔离阻止了这一步。请换一个做法。"
      : "[心腹] Strict isolation blocks this step. Use another approach.";
  const hardRefusal = isAgentHardRefusal(reason);
  const kind = PERSON_DECLINED.has(reason) ? "person" : hardRefusal ? "hard" : "rule";
  const why = {
    person: ["用户在 心腹 里拒绝了这个请求", "the user declined it in 心腹"],
    hard: [
      "它碰到了 心腹 的硬限制（根目录、主目录本身、系统目录、心腹 数据目录、凭据位置或提权），用户也放不开",
      "it hit one of 心腹的 hard limits (the root or home folder itself, system folders, 心腹的 data, credentials or privilege escalation), which the user cannot lift either",
    ],
    rule: ["心腹 的安全规则没有允许它", "心腹的 safety rules did not allow it"],
  }[kind];
  return language === "zh"
    ? `[心腹] 你刚才的请求没有执行：${why[0]}。不要重复同样的请求；换一种不需要它的做法接着做（例如只读、改在工作文件夹里做），做不到就告诉用户需要什么、为什么。`
    : `[心腹] Your last request was not carried out: ${why[1]}. Do not repeat the same request; carry on another way that does not need it (for example read-only, or inside your work folder), or tell the user what you need and why.`;
}
