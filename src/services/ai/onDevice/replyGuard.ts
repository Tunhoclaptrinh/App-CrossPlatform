/**
 * Keeps a tiny on-device model honest: it may only reuse words from the note
 * plus a few confirmation words that carry no fact. Anything else (an amount, a
 * place, an item copied from the prompt or made up) rejects the whole reply.
 */
export type ReplyLanguage = 'vi' | 'en';

const CONFIRMATION_WORDS: Record<ReplyLanguage, ReadonlySet<string>> = {
  vi: new Set(
    ('đã lưu ghi chú nhớ lại cho bạn của mình tôi eve nhé nha ạ rồi xong được về việc này đó ' +
      'cần sẽ giúp vâng dạ ok okay').split(' '),
  ),
  en: new Set(
    ('got it i ve ll have has been is was saved save noted note remembered remember your you ' +
      'the a an this that for of about to and in at on me we will now okay ok sure done great ' +
      'thanks eve').split(' '),
  ),
};

// Characters only Vietnamese uses; é or à alone can appear in English notes.
const VIETNAMESE_LETTERS = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;

// Words that are not also unaccented Vietnamese; weak ones need a second match.
const STRONG_ENGLISH = new Set(
  'bought paid spent remember tomorrow yesterday today please meeting keys with from'.split(' '),
);
const WEAK_ENGLISH = new Set('the my at of for this and is was morning tonight'.split(' '));

const SEPARATORS = /[\s.,!?;:"“”‘’'()[\]{}<>*_~+=|\\/–—…-]+/;
const EMOJI = /[←-⯿️‍]|[\uD83C-\uDBFF][\uDC00-\uDFFF]/g;

function words(text: string): string[] {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(EMOJI, ' ')
    .replace(/(\d)[.,](?=\d{3}(?!\d))/g, '$1') // 30.000 and 30000 are the same amount
    .split(SEPARATORS)
    .filter(Boolean);
}

const withoutMarks = (word: string) =>
  word.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

/** Language of the note when its text makes it clear, otherwise the app setting. */
export function noteLanguage(note: string, appLanguage: ReplyLanguage): ReplyLanguage {
  if (VIETNAMESE_LETTERS.test(note.normalize('NFC'))) return 'vi';
  const score = [...new Set(words(note))].reduce(
    (total, word) => total + (STRONG_ENGLISH.has(word) ? 2 : WEAK_ENGLISH.has(word) ? 1 : 0),
    0,
  );
  return score >= 2 ? 'en' : appLanguage;
}

/** True when every word of the reply comes from the note or only confirms the save. */
export function isGroundedReply(reply: string, note: string, language: ReplyLanguage): boolean {
  const noteWords = new Set(words(note));
  // A note typed without marks may be answered with them ("tu" → "tủ").
  const unaccented = !VIETNAMESE_LETTERS.test(note.normalize('NFC'));
  const replyWords = words(reply);
  return (
    replyWords.length > 0 &&
    replyWords.every(
      word =>
        CONFIRMATION_WORDS[language].has(word) ||
        noteWords.has(word) ||
        (unaccented && noteWords.has(withoutMarks(word))),
    )
  );
}
