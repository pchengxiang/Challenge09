/**
 * 找出單一關鍵字在文字中出現的所有位置
 */
export function findMatches(text, keyword) {
    const matches = [];

    if (!keyword?.word?.trim()) return matches;

    const source = text.toLowerCase();
    const target = keyword.word.toLowerCase();

    let position = 0;

    while (true) {
        const index = source.indexOf(target, position);

        if (index === -1) break;

        matches.push({
            word: keyword.word,
            start: index,
            end: index + keyword.word.length,
            type: keyword.type
        });

        position = index + target.length;
    }

    return matches;
}

/**
 * 處理不同關鍵字之間的重疊
 * 優先保留較長的匹配結果
 */
export function resolveOverlaps(matches) {
    const sorted = [...matches].sort((a, b) => {
        const lengthA = a.end - a.start;
        const lengthB = b.end - b.start;

        return lengthB - lengthA || a.start - b.start;
    });

    const result = [];

    for (const match of sorted) {
        const overlaps = result.some(existing =>
            match.start < existing.end &&
            match.end > existing.start
        );

        if (!overlaps) {
            result.push(match);
        }
    }

    return result.sort((a, b) => a.start - b.start);
}

/**
 * 掃描全文，回傳最終匹配結果
 */
export function scanText(text, keywords) {
    const matches = [];

    if (Array.isArray(keywords)) {
        for (const keyword of keywords) matches.push(...findMatches(text, keyword));
    }
    return resolveOverlaps(matches);
}
