import { type Token, marked } from 'marked';

function inlineText(tokens: Token[]): string {
    return tokens
        .map((token) => {
            if (token.type === 'br') return ' ';
            if (token.type === 'image' || token.type === 'html') return '';
            if ('tokens' in token && Array.isArray(token.tokens)) return inlineText(token.tokens);
            return 'text' in token && typeof token.text === 'string' ? token.text : '';
        })
        .join('');
}

export function getPostPreview(body: string | undefined): string {
    if (!body) return '';

    for (const block of marked.lexer(body)) {
        if (block.type !== 'paragraph' || !Array.isArray(block.tokens)) continue;
        const paragraph = inlineText(block.tokens).replace(/\s+/g, ' ').trim();
        if (!paragraph) continue;

        const characters = Array.from(paragraph);
        const limit = 160;
        if (characters.length <= limit) return paragraph;

        const start = characters.slice(0, limit).join('');
        const sentence = start.match(/^.*[。！？!?](?:[」』”’)]*)|^.*[.!?](?=\s)/)?.[0];
        if (sentence && Array.from(sentence).length >= 60) return sentence;

        // 中文可以直接截断，空格分词的文本尽量保留完整单词。
        const wordEnd = start.match(/\s+\p{Script=Latin}+$/u)?.index;
        return (wordEnd === undefined ? start : start.slice(0, wordEnd)).trimEnd() + '…';
    }

    return '';
}
