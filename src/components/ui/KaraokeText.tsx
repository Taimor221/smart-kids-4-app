import { tokenizeWords } from '../../services/tts';

interface KaraokeTextProps {
  text: string;
  activeWordIndex: number;
  selectedWord?: string | null;
  onWordClick?: (cleanWord: string, rawWord: string) => void;
  className?: string;
}

export function cleanDictionaryKey(raw: string): string {
  return raw.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/gi, '');
}

export function KaraokeText({
  text,
  activeWordIndex,
  selectedWord,
  onWordClick,
  className = 'text-2xl sm:text-3xl font-semibold',
}: KaraokeTextProps) {
  const tokens = tokenizeWords(text);

  return (
    <p className={`font-en flex flex-wrap gap-x-2 gap-y-2 leading-relaxed ${className}`} dir="ltr">
      {tokens.map((tok, idx) => {
        const clean = cleanDictionaryKey(tok.word);
        const isSpoken = idx === activeWordIndex;
        const isSelected = Boolean(selectedWord && clean && selectedWord === clean);

        if (onWordClick) {
          return (
            <button
              key={`${idx}-${tok.word}`}
              type="button"
              onClick={() => onWordClick(clean, tok.word)}
              className={`px-1.5 py-0.5 rounded-lg transition-colors duration-150 cursor-pointer ${
                isSpoken
                  ? 'bg-[#0F766E] text-white shadow-xs'
                  : isSelected
                    ? 'bg-[#FEF3C7] text-[#92400E] ring-1 ring-[#F59E0B]'
                    : 'hover:bg-[#F3F1EC] text-[#1F2937]'
              }`}
            >
              {tok.word}
            </button>
          );
        }

        return (
          <span
            key={`${idx}-${tok.word}`}
            className={`px-1.5 py-0.5 rounded-lg transition-colors duration-150 ${
              isSpoken ? 'bg-[#0F766E] text-white' : 'text-[#1F2937]'
            }`}
          >
            {tok.word}
          </span>
        );
      })}
    </p>
  );
}
