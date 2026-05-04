'use client';

import { useState, useCallback } from 'react';
import { GameState, Position, Piece } from '@/types/chess';
import {
  createInitialGameState,
  getValidMoves,
  executeMove,
  getGameStatus,
  isPawnPromotion,
  getPieceSymbol,
  PieceColor,
} from '@/utils/chess';

const ChessSquare = ({
  row,
  col,
  piece,
  isSelected,
  isValidMove,
  onClick,
}: {
  row: number;
  col: number;
  piece: Piece | null;
  isSelected: boolean;
  isValidMove: boolean;
  onClick: (row: number, col: number) => void;
}) => {
  const isLightSquare = (row + col) % 2 === 0;
  const bgColor = isLightSquare ? 'bg-amber-100' : 'bg-amber-700';
  const selectedBorder = isSelected ? 'ring-4 ring-blue-500' : '';
  const validMoveIndicator = isValidMove ? 'bg-green-500/30' : '';

  return (
    <button
      onClick={() => onClick(row, col)}
      className={`relative w-full aspect-square ${bgColor} ${selectedBorder} ${validMoveIndicator} flex items-center justify-center text-4xl transition-all hover:brightness-90`}
    >
      {piece && (
        <span className={`select-none ${piece.color === 'white' ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]' : 'text-gray-900 drop-shadow-[0_1px_1px_rgba(255,255,255,0.3)]'}`}>
          {getPieceSymbol(piece)}
        </span>
      )}
      {isValidMove && !piece && (
        <div className="absolute w-3 h-3 bg-green-600 rounded-full opacity-60" />
      )}
    </button>
  );
};

const PromotionModal = ({
  color,
  onSelect,
}: {
  color: PieceColor;
  onSelect: (pieceType: 'queen' | 'rook' | 'bishop' | 'knight') => void;
}) => {
  const pieces: ('queen' | 'rook' | 'bishop' | 'knight')[] = ['queen', 'rook', 'bishop', 'knight'];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 shadow-2xl">
        <h2 className="text-lg font-bold mb-4 text-center">
          {color === 'white' ? 'White' : 'Black'} promotes pawn
        </h2>
        <div className="flex gap-4">
          {pieces.map((type) => (
            <button
              key={type}
              onClick={() => onSelect(type)}
              className="w-16 h-16 flex items-center justify-center text-5xl bg-gray-100 rounded hover:bg-gray-200 transition-colors"
            >
              {color === 'white'
                ? (type === 'queen' ? '♕' : type === 'rook' ? '♖' : type === 'bishop' ? '♗' : '♘')
                : (type === 'queen' ? '♛' : type === 'rook' ? '♜' : type === 'bishop' ? '♝' : '♞')
              }
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default function ChessBoard() {
  const [gameState, setGameState] = useState<GameState>(createInitialGameState);
  const [promotionMove, setPromotionMove] = useState<{ from: Position; to: Position } | null>(null);

  const handleSquareClick = useCallback((row: number, col: number) => {
    if (gameState.isCheckmate || gameState.isStalemate) return;

    const clickedPiece = gameState.board[row][col].piece;
    const selectedSquare = gameState.selectedSquare;

    // If a piece is already selected
    if (selectedSquare) {
      const isValidMove = gameState.validMoves.some(
        (m) => m.row === row && m.col === col
      );

      if (isValidMove) {
        const movingPiece = gameState.board[selectedSquare.row][selectedSquare.col].piece!;

        // Check for pawn promotion
        if (isPawnPromotion(gameState.board, { row, col }, movingPiece)) {
          setPromotionMove({
            from: selectedSquare,
            to: { row, col },
          });
          return;
        }

        // Execute the move
        const { newBoard, capturedPiece } = executeMove(
          gameState.board,
          selectedSquare,
          { row, col }
        );

        const nextTurn: PieceColor = gameState.currentTurn === 'white' ? 'black' : 'white';
        const gameStatus = getGameStatus(newBoard, nextTurn);
        const capturedPieces = {
          ...gameState.capturedPieces,
          white: nextTurn === 'white'
            ? [...gameState.capturedPieces.white, ...(capturedPiece ? [capturedPiece] : [])]
            : gameState.capturedPieces.white,
          black: nextTurn === 'black'
            ? [...gameState.capturedPieces.black, ...(capturedPiece ? [capturedPiece] : [])]
            : gameState.capturedPieces.black,
        };

        const newMove = {
          from: selectedSquare,
          to: { row, col },
          piece: movingPiece,
          capturedPiece,
          isEnPassant: false,
          isCastling: false,
        };

        setGameState({
          board: newBoard,
          currentTurn: nextTurn,
          selectedSquare: null,
          validMoves: [],
          moveHistory: [...gameState.moveHistory, newMove],
          isCheck: gameStatus.isCheck,
          isCheckmate: gameStatus.isCheckmate,
          isStalemate: gameStatus.isStalemate,
          capturedPieces,
        });
        return;
      }
    }

    // Select a new piece
    if (clickedPiece && clickedPiece.color === gameState.currentTurn) {
      const validMoves = getValidMoves(gameState.board, row, col);
      setGameState({
        ...gameState,
        selectedSquare: { row, col },
        validMoves,
      });
    } else {
      setGameState({
        ...gameState,
        selectedSquare: null,
        validMoves: [],
      });
    }
  }, [gameState]);

  const handlePromotionSelect = (pieceType: 'queen' | 'rook' | 'bishop' | 'knight') => {
    if (!promotionMove) return;

    const { from, to } = promotionMove;
    const movingPiece = gameState.board[from.row][from.col].piece!;

    // Create new board and execute move with promotion
    const newBoard = executeMove(gameState.board, from, to).newBoard;
    newBoard[to.row][to.col].piece = {
      type: pieceType,
      color: movingPiece.color,
      hasMoved: true,
    };

    const nextTurn: PieceColor = gameState.currentTurn === 'white' ? 'black' : 'white';
    const gameStatus = getGameStatus(newBoard, nextTurn);

    setGameState({
      board: newBoard,
      currentTurn: nextTurn,
      selectedSquare: null,
      validMoves: [],
      moveHistory: gameState.moveHistory,
      isCheck: gameStatus.isCheck,
      isCheckmate: gameStatus.isCheckmate,
      isStalemate: gameStatus.isStalemate,
      capturedPieces: gameState.capturedPieces,
    });

    setPromotionMove(null);
  };

  const renderBoard = () => {
    const rows = [];
    for (let row = 0; row < 8; row++) {
      const squares = [];
      for (let col = 0; col < 8; col++) {
        const piece = gameState.board[row][col].piece;
        const isSelected = gameState.selectedSquare?.row === row && gameState.selectedSquare?.col === col;
        const isValidMove = gameState.validMoves.some((m) => m.row === row && m.col === col);

        squares.push(
          <ChessSquare
            key={`${row}-${col}`}
            row={row}
            col={col}
            piece={piece}
            isSelected={isSelected}
            isValidMove={isValidMove}
            onClick={handleSquareClick}
          />
        );
      }
      rows.push(
        <div key={row} className="grid grid-cols-8 w-full max-w-md mx-auto border-4 border-gray-800">
          {squares}
        </div>
      );
    }
    return rows;
  };

  const getStatusMessage = () => {
    if (gameState.isCheckmate) {
      return `Checkmate! ${gameState.currentTurn === 'white' ? 'Black' : 'White'} wins!`;
    }
    if (gameState.isStalemate) {
      return 'Stalemate! Draw.';
    }
    if (gameState.isCheck) {
      return `Check! ${gameState.currentTurn === 'white' ? 'White' : 'Black'}'s turn`;
    }
    return `${gameState.currentTurn.charAt(0).toUpperCase() + gameState.currentTurn.slice(1)}'s turn`;
  };

  return (
    <div className="min-h-screen bg-neutral-900 flex flex-col items-center justify-center p-4">
      <div className="mb-6 text-center">
        <h1 className="text-4xl font-bold text-white mb-2">Chess</h1>
        <div className="text-xl text-gray-300 font-medium">{getStatusMessage()}</div>
      </div>

      <div className="flex flex-col md:flex-row gap-8 items-start">
        <div className="flex flex-col gap-0 w-full max-w-md">
          {renderBoard()}
        </div>

      <div className="flex flex-col gap-6 min-w-[200px]">
          <div className="bg-neutral-800 rounded-lg p-4">
            <h3 className="text-white font-semibold mb-2">Captured Pieces</h3>
            <div className="flex flex-col gap-2">
              <div>
                <span className="text-gray-400 text-sm">White captured:</span>
                <div className="text-2xl text-white">
                  {gameState.capturedPieces.white.map((p, i) => (
                    <span key={i} className="mr-1">{getPieceSymbol(p)}</span>
                  ))}
                </div>
              </div>
              <div>
                <span className="text-gray-400 text-sm">Black captured:</span>
                <div className="text-2xl text-white">
                  {gameState.capturedPieces.black.map((p, i) => (
                    <span key={i} className="mr-1">{getPieceSymbol(p)}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-neutral-800 rounded-lg p-4">
            <h3 className="text-white font-semibold mb-2">Move History</h3>
            <div className="h-40 overflow-y-auto text-sm text-gray-300">
              {gameState.moveHistory.length === 0 ? (
                <p className="text-gray-500">No moves yet</p>
              ) : (
                <ul className="space-y-1">
                  {gameState.moveHistory.map((move, i) => (
                    <li key={i}>
                      {i + 1}. {String.fromCharCode(97 + move.from.col)}{8 - move.from.row} → {String.fromCharCode(97 + move.to.col)}{8 - move.to.row}
                      {move.capturedPiece && ` (captures ${move.capturedPiece.type})`}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <button
            onClick={() => setGameState(createInitialGameState())}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
          >
            New Game
          </button>
        </div>
      </div>

      {promotionMove && (
        <PromotionModal
          color={gameState.currentTurn}
          onSelect={handlePromotionSelect}
        />
      )}
    </div>
  );
}
