import { type Token, marked } from 'marked';

const previewLength = 80;

function plainText(tokens: Token[], separator = ''): string {
    return tokens
        .map((token) => {
            if (token.type === 'br' || token.type === 'space') return ' ';
            if (token.type === 'image' || token.type === 'html') return '';
            if (token.type === 'list') return plainText(token.items, ' ');
            if (token.type === 'table') {
                return [token.header, ...token.rows].flat().map((cell) => plainText(cell.tokens)).join(' ');
            }
            if ('tokens' in token && Array.isArray(token.tokens)) return plainText(token.tokens, token.type === 'blockquote' ? ' ' : '');
            return 'text' in token && typeof token.text === 'string' ? token.text : '';
        })
        .join(separator);
}

export function getPostPreview(body: string | undefined): string {
    if (!body) return '';
    const text = plainText(marked.lexer(body), ' ').replace(/\s+/g, ' ').trim();
    const characters = Array.from(text);
    return characters.length > previewLength ? characters.slice(0, previewLength).join('') + '…' : text;
}
