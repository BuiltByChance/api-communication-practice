module.exports = function createReceiver() {
  const seen = new Set();
  const books = new Map();
  return {
    accept({eventId, book, version, stock}) {
      if (seen.has(eventId)) return false;
      seen.add(eventId);
      const prev = books.get(book);
      if (prev && version <= prev.version) return false;
      books.set(book, {version, stock});
      return true;
    },
    current(book) {
      return books.get(book)?.stock ?? null;
    }
  };
};
