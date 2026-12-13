module.exports = function createReceiver() {
  const books = new Map();
  return {
    accept(event) {
      books.set(event.book, event.stock);
      return true;
    },
    current(book) {
      return books.get(book) || null;
    }
  };
};
