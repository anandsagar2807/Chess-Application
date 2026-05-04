import type {
  Board,
  Piece,
  PieceColor,
  PieceType,
  Position,
  Move,
  GameState,
} from '@/types/chess';
import { PIECE_SYMBOLS, PIECE_SYMBOLS_BLACK } from '@/types/chess';

export type { PieceColor, PieceType, Piece, Position, Board, GameState, Move };

const createEmptyBoard = (): Board => {
  return Array(8).fill(null).map(() =>
    Array(8).fill(null).map(() => ({ piece: null }))
  );
};

const createPiece = (type: PieceType, color: PieceColor): Piece => ({
  type,
  color,
  hasMoved: false,
});

export const initializeBoard = (): Board => {
  const board: Board = createEmptyBoard();

  // Place pawns
  for (let col = 0; col < 8; col++) {
    board[1][col].piece = createPiece('pawn', 'black');
    board[6][col].piece = createPiece('pawn', 'white');
  }

  // Place other pieces
  const backRow: PieceType[] = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];

  for (let col = 0; col < 8; col++) {
    board[0][col].piece = createPiece(backRow[col], 'black');
    board[7][col].piece = createPiece(backRow[col], 'white');
  }

  return board;
};

export const cloneBoard = (board: Board): Board => {
  return board.map(row =>
    row.map(square => ({
      piece: square.piece ? { ...square.piece } : null,
    }))
  );
};

export const getPieceAt = (board: Board, row: number, col: number): Piece | null => {
  if (row < 0 || row > 7 || col < 0 || col > 7) return null;
  return board[row][col].piece;
};

export const isPositionValid = (row: number, col: number): boolean => {
  return row >= 0 && row <= 7 && col >= 0 && col <= 7;
};

export const isEnemyPiece = (piece: Piece | null, color: PieceColor): boolean => {
  return piece !== null && piece.color !== color;
};

export const isOwnPiece = (piece: Piece | null, color: PieceColor): boolean => {
  return piece !== null && piece.color === color;
};

const getPawnMoves = (board: Board, row: number, col: number, piece: Piece): Position[] => {
  const moves: Position[] = [];
  const direction = piece.color === 'white' ? -1 : 1;
  const startRow = piece.color === 'white' ? 6 : 1;

  // Move forward one square
  const newRow = row + direction;
  if (isPositionValid(newRow, col) && !getPieceAt(board, newRow, col)) {
    moves.push({ row: newRow, col });

    // Move forward two squares from starting position
    if (row === startRow) {
      const twoForward = row + 2 * direction;
      if (!getPieceAt(board, twoForward, col)) {
        moves.push({ row: twoForward, col });
      }
    }
  }

  // Capture diagonally
  for (const dc of [-1, 1]) {
    const captureCol = col + dc;
    if (isPositionValid(newRow, captureCol)) {
      const targetPiece = getPieceAt(board, newRow, captureCol);
      if (isEnemyPiece(targetPiece, piece.color)) {
        moves.push({ row: newRow, col: captureCol });
      }
    }
  }

  return moves;
};

const getRookMoves = (board: Board, row: number, col: number, piece: Piece): Position[] => {
  const moves: Position[] = [];
  const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]];

  for (const [dr, dc] of directions) {
    let r = row + dr;
    let c = col + dc;
    while (isPositionValid(r, c)) {
      const targetPiece = getPieceAt(board, r, c);
      if (!targetPiece) {
        moves.push({ row: r, col: c });
      } else {
        if (isEnemyPiece(targetPiece, piece.color)) {
          moves.push({ row: r, col: c });
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return moves;
};

const getKnightMoves = (board: Board, row: number, col: number, piece: Piece): Position[] => {
  const moves: Position[] = [];
  const offsets = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];

  for (const [dr, dc] of offsets) {
    const r = row + dr;
    const c = col + dc;
    if (isPositionValid(r, c)) {
      const targetPiece = getPieceAt(board, r, c);
      if (!targetPiece || isEnemyPiece(targetPiece, piece.color)) {
        moves.push({ row: r, col: c });
      }
    }
  }

  return moves;
};

const getBishopMoves = (board: Board, row: number, col: number, piece: Piece): Position[] => {
  const moves: Position[] = [];
  const directions = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

  for (const [dr, dc] of directions) {
    let r = row + dr;
    let c = col + dc;
    while (isPositionValid(r, c)) {
      const targetPiece = getPieceAt(board, r, c);
      if (!targetPiece) {
        moves.push({ row: r, col: c });
      } else {
        if (isEnemyPiece(targetPiece, piece.color)) {
          moves.push({ row: r, col: c });
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return moves;
};

const getQueenMoves = (board: Board, row: number, col: number, piece: Piece): Position[] => {
  return [...getRookMoves(board, row, col, piece), ...getBishopMoves(board, row, col, piece)];
};

const getKingMoves = (board: Board, row: number, col: number, piece: Piece): Position[] => {
  const moves: Position[] = [];
  const offsets = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1], [0, 1],
    [1, -1], [1, 0], [1, 1],
  ];

  for (const [dr, dc] of offsets) {
    const r = row + dr;
    const c = col + dc;
    if (isPositionValid(r, c)) {
      const targetPiece = getPieceAt(board, r, c);
      if (!targetPiece || isEnemyPiece(targetPiece, piece.color)) {
        moves.push({ row: r, col: c });
      }
    }
  }

  // Castling
  if (!piece.hasMoved && !isKingInCheck(board, piece.color)) {
    // Kingside castling
    if (!getPieceAt(board, row, 5) && !getPieceAt(board, row, 6)) {
      const rook = getPieceAt(board, row, 7);
      if (rook && rook.type === 'rook' && !rook.hasMoved) {
        moves.push({ row, col: 6 });
      }
    }
    // Queenside castling
    if (!getPieceAt(board, row, 3) && !getPieceAt(board, row, 2) && !getPieceAt(board, row, 1)) {
      const rook = getPieceAt(board, row, 0);
      if (rook && rook.type === 'rook' && !rook.hasMoved) {
        moves.push({ row, col: 2 });
      }
    }
  }

  return moves;
};

export const getValidMovesForPiece = (board: Board, row: number, col: number): Position[] => {
  const piece = getPieceAt(board, row, col);
  if (!piece) return [];

  switch (piece.type) {
    case 'pawn':
      return getPawnMoves(board, row, col, piece);
    case 'rook':
      return getRookMoves(board, row, col, piece);
    case 'knight':
      return getKnightMoves(board, row, col, piece);
    case 'bishop':
      return getBishopMoves(board, row, col, piece);
    case 'queen':
      return getQueenMoves(board, row, col, piece);
    case 'king':
      return getKingMoves(board, row, col, piece);
    default:
      return [];
  }
};

export const findKing = (board: Board, color: PieceColor): Position | null => {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = getPieceAt(board, row, col);
      if (piece && piece.type === 'king' && piece.color === color) {
        return { row, col };
      }
    }
  }
  return null;
};

export const isSquareAttacked = (board: Board, row: number, col: number, byColor: PieceColor): boolean => {
  // Check for pawn attacks
  const pawnDir = byColor === 'white' ? 1 : -1;
  for (const dc of [-1, 1]) {
    const r = row + pawnDir;
    const c = col + dc;
    if (isPositionValid(r, c)) {
      const piece = getPieceAt(board, r, c);
      if (piece && piece.type === 'pawn' && piece.color === byColor) {
        return true;
      }
    }
  }

  // Check for knight attacks
  const knightOffsets = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightOffsets) {
    const r = row + dr;
    const c = col + dc;
    if (isPositionValid(r, c)) {
      const piece = getPieceAt(board, r, c);
      if (piece && piece.type === 'knight' && piece.color === byColor) {
        return true;
      }
    }
  }

  // Check for king attacks
  const kingOffsets = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1], [0, 1],
    [1, -1], [1, 0], [1, 1],
  ];
  for (const [dr, dc] of kingOffsets) {
    const r = row + dr;
    const c = col + dc;
    if (isPositionValid(r, c)) {
      const piece = getPieceAt(board, r, c);
      if (piece && piece.type === 'king' && piece.color === byColor) {
        return true;
      }
    }
  }

  // Check for rook/queen attacks (straight lines)
  const straightDirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  for (const [dr, dc] of straightDirs) {
    let r = row + dr;
    let c = col + dc;
    while (isPositionValid(r, c)) {
      const piece = getPieceAt(board, r, c);
      if (piece) {
        if (piece.color === byColor && (piece.type === 'rook' || piece.type === 'queen')) {
          return true;
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Check for bishop/queen attacks (diagonals)
  const diagDirs = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  for (const [dr, dc] of diagDirs) {
    let r = row + dr;
    let c = col + dc;
    while (isPositionValid(r, c)) {
      const piece = getPieceAt(board, r, c);
      if (piece) {
        if (piece.color === byColor && (piece.type === 'bishop' || piece.type === 'queen')) {
          return true;
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
};

export const isKingInCheck = (board: Board, color: PieceColor): boolean => {
  const kingPos = findKing(board, color);
  if (!kingPos) return false;
  return isSquareAttacked(board, kingPos.row, kingPos.col, color === 'white' ? 'black' : 'white');
};

export const filterMovesThatLeaveKingInCheck = (
  board: Board,
  row: number,
  col: number,
  moves: Position[],
  pieceColor: PieceColor
): Position[] => {
  return moves.filter(move => {
    const testBoard = cloneBoard(board);
    testBoard[move.row][move.col].piece = testBoard[row][col].piece;
    testBoard[row][col].piece = null;
    return !isKingInCheck(testBoard, pieceColor);
  });
};

export const executeMove = (board: Board, from: Position, to: Position): { newBoard: Board; capturedPiece: Piece | null } => {
  const newBoard = cloneBoard(board);
  const piece = newBoard[from.row][from.col].piece!;
  const capturedPiece = newBoard[to.row][to.col].piece;

  newBoard[to.row][to.col].piece = piece;
  newBoard[from.row][from.col].piece = null;
  piece.hasMoved = true;

  return { newBoard, capturedPiece };
};

export const getValidMoves = (board: Board, row: number, col: number): Position[] => {
  const piece = getPieceAt(board, row, col);
  if (!piece) return [];

  let moves = getValidMovesForPiece(board, row, col);
  moves = filterMovesThatLeaveKingInCheck(board, row, col, moves, piece.color);

  return moves;
};

export const getAllValidMoves = (board: Board, color: PieceColor): Move[] => {
  const moves: Move[] = [];

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = getPieceAt(board, row, col);
      if (piece && piece.color === color) {
        const validMoves = getValidMoves(board, row, col);
        for (const move of validMoves) {
          moves.push({
            from: { row, col },
            to: move,
            piece,
            capturedPiece: getPieceAt(board, move.row, move.col),
            isEnPassant: false,
            isCastling: false,
          });
        }
      }
    }
  }

  return moves;
};

export const checkIsCheckmate = (board: Board, color: PieceColor): boolean => {
  if (!isKingInCheck(board, color)) return false;
  const moves = getAllValidMoves(board, color);
  return moves.length === 0;
};

export const checkIsStalemate = (board: Board, color: PieceColor): boolean => {
  if (isKingInCheck(board, color)) return false;
  const moves = getAllValidMoves(board, color);
  return moves.length === 0;
};

export const isPawnPromotion = (board: Board, to: Position, piece: Piece): boolean => {
  if (piece.type !== 'pawn') return false;
  const promotionRow = piece.color === 'white' ? 0 : 7;
  return to.row === promotionRow;
};

export const createInitialGameState = (): GameState => {
  const board = initializeBoard();

  return {
    board,
    currentTurn: 'white',
    selectedSquare: null,
    validMoves: [],
    moveHistory: [],
    isCheck: false,
    isCheckmate: false,
    isStalemate: false,
    capturedPieces: {
      white: [],
      black: [],
    },
  };
};

export const getGameStatus = (board: Board, currentTurn: PieceColor): { isCheck: boolean; isCheckmate: boolean; isStalemate: boolean } => {
  const isCheck = isKingInCheck(board, currentTurn);
  const checkmate = isCheck ? checkIsCheckmate(board, currentTurn) : false;
  const stalemate = !isCheck ? checkIsStalemate(board, currentTurn) : false;

  return { isCheck, isCheckmate: checkmate, isStalemate: stalemate };
};

export const getPieceSymbol = (piece: Piece): string => {
  return piece.color === 'white' ? PIECE_SYMBOLS[piece.type] : PIECE_SYMBOLS_BLACK[piece.type];
};
