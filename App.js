import { StatusBar } from 'expo-status-bar';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Easing, Dimensions } from 'react-native';
import React from 'react';

const { width } = Dimensions.get('window');
const BOARD_SIZE = Math.min(width - 48, 360);
const SQUARE_SIZE = BOARD_SIZE / 3;

export default function App() {
  const [board, setBoard] = React.useState(Array(9).fill(null));
  const [isXNext, setIsXNext] = React.useState(true);
  const [winner, setWinner] = React.useState(null);
  const [winningLine, setWinningLine] = React.useState([]);
  const [scores, setScores] = React.useState({ X: 0, O: 0, draws: 0 });

  // Animation refs
  const glowAnim = React.useRef(new Animated.Value(0)).current;
  const scanlineAnim = React.useRef(new Animated.Value(0)).current;
  const pulseAnim = React.useRef(new Animated.Value(1)).current;
  const squareAnims = React.useRef(Array(9).fill(null).map(() => new Animated.Value(0))).current;
  const winnerAnim = React.useRef(new Animated.Value(0)).current;
  const statusAnim = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    // Continuous glow pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
        Animated.timing(glowAnim, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      ])
    ).start();

    // Scanline sweep
    Animated.loop(
      Animated.timing(scanlineAnim, { toValue: 1, duration: 3000, easing: Easing.linear, useNativeDriver: true })
    ).start();

    // Status pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const calculateWinner = (squares) => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];
    for (let i = 0; i < lines.length; i++) {
      const [a, b, c] = lines[i];
      if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
        return { winner: squares[a], line: lines[i] };
      }
    }
    return null;
  };

  const handleClick = (index) => {
    if (winner || board[index]) return;

    const newBoard = [...board];
    newBoard[index] = isXNext ? 'X' : 'O';
    setBoard(newBoard);
    setIsXNext(!isXNext);

    // Pop animation for the square
    Animated.sequence([
      Animated.timing(squareAnims[index], { toValue: 1, duration: 120, easing: Easing.out(Easing.back(2)), useNativeDriver: true }),
    ]).start();

    const gameResult = calculateWinner(newBoard);
    if (gameResult) {
      setWinner(gameResult.winner);
      setWinningLine(gameResult.line);
      setScores(prev => ({ ...prev, [gameResult.winner]: prev[gameResult.winner] + 1 }));
      // Winner flash
      Animated.loop(
        Animated.sequence([
          Animated.timing(winnerAnim, { toValue: 1, duration: 300, useNativeDriver: false }),
          Animated.timing(winnerAnim, { toValue: 0, duration: 300, useNativeDriver: false }),
        ]),
        { iterations: 5 }
      ).start();
    } else if (newBoard.every(square => square !== null)) {
      setWinner('DRAW');
      setScores(prev => ({ ...prev, draws: prev.draws + 1 }));
    }
  };

  const resetGame = () => {
    squareAnims.forEach(anim => anim.setValue(0));
    winnerAnim.setValue(0);
    setBoard(Array(9).fill(null));
    setIsXNext(true);
    setWinner(null);
    setWinningLine([]);
  };

  const glowColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(0,255,255,0.3)', 'rgba(0,255,255,0.9)'],
  });

  const scanlineY = scanlineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-20, BOARD_SIZE + 20],
  });

  const getStatus = () => {
    if (winner === 'DRAW') return '— STALEMATE —';
    if (winner) return `UNIT ${winner} VICTORIOUS`;
    return `UNIT ${isXNext ? 'X' : 'O'} — ENGAGE`;
  };

  const getPlayerColor = (player) => player === 'X' ? '#00ffff' : '#ff00aa';

  const renderSquare = (index) => {
    const isWinning = winningLine.includes(index);
    const value = board[index];
    const scale = squareAnims[index].interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1],
    });

    const winnerBg = winnerAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [
        value === 'X' ? 'rgba(0,255,255,0.12)' : 'rgba(255,0,170,0.12)',
        value === 'X' ? 'rgba(0,255,255,0.35)' : 'rgba(255,0,170,0.35)',
      ]
    });

    const squareBg = isWinning ? winnerBg : 'rgba(0,20,40,0.7)';

    return (
      <TouchableOpacity
        key={index}
        style={styles.squareTouchable}
        onPress={() => handleClick(index)}
        activeOpacity={0.7}
      >
        <Animated.View style={[
          styles.square,
          { backgroundColor: squareBg },
          isWinning && styles.squareWinning,
        ]}>
          {/* Corner accents */}
          <View style={[styles.corner, styles.cornerTL]} />
          <View style={[styles.corner, styles.cornerTR]} />
          <View style={[styles.corner, styles.cornerBL]} />
          <View style={[styles.corner, styles.cornerBR]} />

          {value && (
            <Animated.Text style={[
              styles.squareText,
              { color: getPlayerColor(value), transform: [{ scale }] },
              value === 'X' ? styles.xGlow : styles.oGlow,
            ]}>
              {value}
            </Animated.Text>
          )}
        </Animated.View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Background grid lines */}
      <View style={styles.bgGrid} pointerEvents="none">
        {[...Array(10)].map((_, i) => (
          <View key={`h${i}`} style={[styles.bgGridLineH, { top: `${i * 11}%` }]} />
        ))}
        {[...Array(10)].map((_, i) => (
          <View key={`v${i}`} style={[styles.bgGridLineV, { left: `${i * 11}%` }]} />
        ))}
      </View>

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerAccent} />
        <Text style={styles.subtitle}>TACTICAL GRID SYSTEM v2.4</Text>
        <Text style={styles.title}>TIC{'\n'}TAC{'\n'}TOE</Text>
        <View style={styles.headerAccent} />
      </View>

      {/* Score Panel */}
      <View style={styles.scorePanel}>
        <View style={styles.scoreUnit}>
          <Text style={styles.scoreLabelX}>UNIT X</Text>
          <Text style={styles.scoreValueX}>{String(scores.X).padStart(2, '0')}</Text>
        </View>
        <View style={styles.scoreDivider}>
          <Text style={styles.scoreDrawLabel}>DRAW</Text>
          <Text style={styles.scoreDrawValue}>{String(scores.draws).padStart(2, '0')}</Text>
        </View>
        <View style={styles.scoreUnit}>
          <Text style={styles.scoreLabelO}>UNIT O</Text>
          <Text style={styles.scoreValueO}>{String(scores.O).padStart(2, '0')}</Text>
        </View>
      </View>

      {/* Status */}
      <Animated.View style={[styles.statusContainer, { transform: [{ scale: pulseAnim }] }]}>
        <View style={styles.statusIndicator} />
        <Text style={[
          styles.statusText,
          winner && winner !== 'DRAW' && { color: getPlayerColor(winner) },
          winner === 'DRAW' && { color: '#ffff00' },
        ]}>
          {getStatus()}
        </Text>
        <View style={styles.statusIndicator} />
      </Animated.View>

      {/* Board */}
      <View style={[styles.boardWrapper, { width: BOARD_SIZE + 8, height: BOARD_SIZE + 8 }]}>
        {/* Animated border glow */}
        <Animated.View style={[styles.boardGlow, { borderColor: glowColor, shadowColor: '#00ffff' }]} />

        {/* Scanline */}
        <Animated.View style={[styles.scanline, { transform: [{ translateY: scanlineY }] }]} pointerEvents="none" />

        <View style={[styles.board, { width: BOARD_SIZE, height: BOARD_SIZE }]}>
          <View style={styles.row}>
            {renderSquare(0)}{renderSquare(1)}{renderSquare(2)}
          </View>
          <View style={styles.row}>
            {renderSquare(3)}{renderSquare(4)}{renderSquare(5)}
          </View>
          <View style={styles.row}>
            {renderSquare(6)}{renderSquare(7)}{renderSquare(8)}
          </View>
        </View>
      </View>

      {/* Buttons */}
      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.resetButton} onPress={resetGame} activeOpacity={0.7}>
          <View style={styles.resetButtonInner}>
            <Text style={styles.resetButtonText}>[ RESET GRID ]</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Footer */}
      <Text style={styles.footer}>◈ SYS.INITIALIZED ◈ AWAITING COMMAND ◈</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020c18',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },

  // Background grid
  bgGrid: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    overflow: 'hidden',
  },
  bgGridLineH: {
    position: 'absolute',
    left: 0, right: 0,
    height: 1,
    backgroundColor: 'rgba(0,255,255,0.04)',
  },
  bgGridLineV: {
    position: 'absolute',
    top: 0, bottom: 0,
    width: 1,
    backgroundColor: 'rgba(0,255,255,0.04)',
  },

  // Header
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  headerAccent: {
    width: 120,
    height: 1,
    backgroundColor: '#00ffff',
    shadowColor: '#00ffff',
    shadowOpacity: 1,
    shadowRadius: 6,
    marginVertical: 6,
  },
  subtitle: {
    fontFamily: 'Courier',
    fontSize: 9,
    color: '#00ffff',
    letterSpacing: 4,
    opacity: 0.7,
    marginBottom: 4,
  },
  title: {
    fontFamily: 'Courier',
    fontSize: 42,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 12,
    textAlign: 'center',
    lineHeight: 44,
    textShadowColor: '#00ffff',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },

  // Score Panel
  scorePanel: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(0,255,255,0.2)',
    borderRadius: 4,
    paddingHorizontal: 24,
    paddingVertical: 10,
    marginBottom: 18,
    width: '100%',
    maxWidth: 360,
  },
  scoreUnit: {
    flex: 1,
    alignItems: 'center',
  },
  scoreLabelX: {
    fontFamily: 'Courier',
    fontSize: 10,
    color: '#00ffff',
    letterSpacing: 3,
    opacity: 0.8,
  },
  scoreValueX: {
    fontFamily: 'Courier',
    fontSize: 28,
    fontWeight: '900',
    color: '#00ffff',
    textShadowColor: '#00ffff',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  scoreLabelO: {
    fontFamily: 'Courier',
    fontSize: 10,
    color: '#ff00aa',
    letterSpacing: 3,
    opacity: 0.8,
  },
  scoreValueO: {
    fontFamily: 'Courier',
    fontSize: 28,
    fontWeight: '900',
    color: '#ff00aa',
    textShadowColor: '#ff00aa',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  scoreDivider: {
    paddingHorizontal: 16,
    alignItems: 'center',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  scoreDrawLabel: {
    fontFamily: 'Courier',
    fontSize: 9,
    color: '#888',
    letterSpacing: 2,
  },
  scoreDrawValue: {
    fontFamily: 'Courier',
    fontSize: 22,
    fontWeight: '700',
    color: '#888',
  },

  // Status
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
    gap: 10,
  },
  statusIndicator: {
    width: 6,
    height: 6,
    backgroundColor: '#00ffff',
    borderRadius: 1,
    shadowColor: '#00ffff',
    shadowOpacity: 1,
    shadowRadius: 6,
  },
  statusText: {
    fontFamily: 'Courier',
    fontSize: 13,
    color: '#00ffff',
    letterSpacing: 3,
    fontWeight: '700',
    textShadowColor: '#00ffff',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },

  // Board wrapper & glow
  boardWrapper: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  boardGlow: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    borderWidth: 1,
    borderRadius: 2,
    shadowOpacity: 0.9,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
  },
  scanline: {
    position: 'absolute',
    left: 0, right: 0,
    height: 2,
    backgroundColor: 'rgba(0,255,255,0.15)',
    zIndex: 10,
  },
  board: {
    backgroundColor: 'rgba(0,10,25,0.9)',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
  },

  // Squares
  squareTouchable: {
    width: SQUARE_SIZE,
    height: SQUARE_SIZE,
  },
  square: {
    flex: 1,
    width: SQUARE_SIZE,
    height: SQUARE_SIZE,
    borderWidth: 1,
    borderColor: 'rgba(0,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  squareWinning: {
    borderColor: 'rgba(0,255,255,0.6)',
  },

  // Corner decorations
  corner: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderColor: 'rgba(0,255,255,0.5)',
  },
  cornerTL: {
    top: 4, left: 4,
    borderTopWidth: 1,
    borderLeftWidth: 1,
  },
  cornerTR: {
    top: 4, right: 4,
    borderTopWidth: 1,
    borderRightWidth: 1,
  },
  cornerBL: {
    bottom: 4, left: 4,
    borderBottomWidth: 1,
    borderLeftWidth: 1,
  },
  cornerBR: {
    bottom: 4, right: 4,
    borderBottomWidth: 1,
    borderRightWidth: 1,
  },

  squareText: {
    fontSize: SQUARE_SIZE * 0.48,
    fontFamily: 'Courier',
    fontWeight: '900',
    letterSpacing: -2,
  },
  xGlow: {
    textShadowColor: '#00ffff',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 18,
  },
  oGlow: {
    textShadowColor: '#ff00aa',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 18,
  },

  // Buttons
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  resetButton: {
    borderWidth: 1,
    borderColor: '#00ffff',
    borderRadius: 2,
    overflow: 'hidden',
    shadowColor: '#00ffff',
    shadowOpacity: 0.6,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  resetButtonInner: {
    paddingHorizontal: 28,
    paddingVertical: 12,
    backgroundColor: 'rgba(0,255,255,0.06)',
  },
  resetButtonText: {
    fontFamily: 'Courier',
    color: '#00ffff',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 3,
    textShadowColor: '#00ffff',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },

  // Footer
  footer: {
    fontFamily: 'Courier',
    fontSize: 8,
    color: 'rgba(0,255,255,0.25)',
    letterSpacing: 3,
    textAlign: 'center',
  },
});