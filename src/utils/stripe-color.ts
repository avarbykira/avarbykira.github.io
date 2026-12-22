const palette = ['#dc5046', '#ed8938', '#e9bb38', '#50a070', '#4385bd', '#9571b2'];

// 标签和目录共用同一组颜色，连续两次选中时避免同色。
let previous = '';

export function applyStripeColor(element: HTMLElement) {
    const choices = palette.filter((color) => color !== previous);
    previous = choices[Math.floor(Math.random() * choices.length)];
    element.style.setProperty('--stripe', previous);
}
