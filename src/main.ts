import './styles.css';
import { GameEngine } from './game/gameEngine';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
new GameEngine(canvas);
