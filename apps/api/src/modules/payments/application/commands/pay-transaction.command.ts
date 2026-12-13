export type PayTransactionCardCommand = {
  number: string;
  holderName: string;
  expiry: string;
  cvv: string;
};

export type PayTransactionCommand = {
  transactionUid: string;
  card: PayTransactionCardCommand;
};
