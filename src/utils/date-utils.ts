const SHANGHAI_TIME_ZONE = 'Asia/Shanghai';
const SHANGHAI_OFFSET_MINUTES = 8 * 60;
const SHANGHAI_OFFSET_MS = SHANGHAI_OFFSET_MINUTES * 60 * 1000;

const monthMap: Record<string, number> = {
    jan: 1,
    feb: 2,
    mar: 3,
    apr: 4,
    may: 5,
    jun: 6,
    jul: 7,
    aug: 8,
    sep: 9,
    oct: 10,
    nov: 11,
    dec: 12
};

function createShanghaiDate(year: number, month: number, day: number, hour = 0, minute = 0, second = 0) {
    const local = new Date(0);
    local.setUTCFullYear(year, month - 1, day);
    local.setUTCHours(hour, minute, second);
    if (
        local.getUTCFullYear() !== year ||
        local.getUTCMonth() !== month - 1 ||
        local.getUTCDate() !== day ||
        local.getUTCHours() !== hour ||
        local.getUTCMinutes() !== minute ||
        local.getUTCSeconds() !== second
    ) {
        throw new Error('日期或时间超出范围。');
    }
    return new Date(local.getTime() - SHANGHAI_OFFSET_MS);
}

function parseEnglishMonthDate(value: string) {
    const matched = value
        .trim()
        .match(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2})(?:,)?\s+(\d{4})$/i);

    if (!matched) {
        return null;
    }

    const [, monthName, day, year] = matched;
    const month = monthMap[monthName.slice(0, 3).toLowerCase()];

    return createShanghaiDate(Number(year), month, Number(day));
}

export function parseContentDate(value: string | Date) {
    if (value instanceof Date) {
        return value;
    }

    const normalizedValue = value.trim();

    const fullDateTimeMatch =
        normalizedValue.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/) ??
        normalizedValue.match(/^(\d{4})-(\d{2})-(\d{2})-(\d{2})-(\d{2})(?:-(\d{2}))?$/);
    if (fullDateTimeMatch) {
        const [, year, month, day, hour, minute, second = '0'] = fullDateTimeMatch;
        return createShanghaiDate(Number(year), Number(month), Number(day), Number(hour), Number(minute), Number(second));
    }

    const dateOnlyMatch = normalizedValue.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnlyMatch) {
        const [, year, month, day] = dateOnlyMatch;
        return createShanghaiDate(Number(year), Number(month), Number(day));
    }

    const englishMonthDate = parseEnglishMonthDate(normalizedValue);
    if (englishMonthDate) {
        return englishMonthDate;
    }

    const fallbackDate = new Date(normalizedValue);
    if (!Number.isNaN(fallbackDate.getTime())) {
        return fallbackDate;
    }

    throw new Error(
        `日期格式无效 "${value}"。请使用 YYYY-MM-DD 或 YYYY-MM-DDTHH:mm:ss。`
    );
}

export function formatDateForDisplay(date: Date) {
    return new Intl.DateTimeFormat('zh-CN', {
        timeZone: SHANGHAI_TIME_ZONE,
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    }).format(date);
}

export { SHANGHAI_TIME_ZONE };
