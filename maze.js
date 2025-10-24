/**
 * 미로 생성기 클래스
 * Recursive Backtracking 알고리즘을 사용하여 미로를 생성합니다.
 */
class MazeGenerator {
    constructor(size) {
        this.size = size;
        this.maze = [];
        this.initialize();
    }

    initialize() {
        // 모든 셀을 벽으로 초기화
        for (let i = 0; i < this.size; i++) {
            this.maze[i] = [];
            for (let j = 0; j < this.size; j++) {
                this.maze[i][j] = 1; // 1 = 벽
            }
        }
    }

    generate() {
        // Recursive Backtracking 알고리즘으로 미로 생성
        const stack = [];
        const startX = 1;
        const startY = 1;

        this.maze[startY][startX] = 0; // 0 = 길
        stack.push([startX, startY]);

        const directions = [
            [0, -2], // 위
            [2, 0],  // 오른쪽
            [0, 2],  // 아래
            [-2, 0]  // 왼쪽
        ];

        while (stack.length > 0) {
            const [x, y] = stack[stack.length - 1];
            const neighbors = [];

            // 방문 가능한 이웃 찾기
            for (const [dx, dy] of directions) {
                const nx = x + dx;
                const ny = y + dy;

                if (nx > 0 && nx < this.size - 1 &&
                    ny > 0 && ny < this.size - 1 &&
                    this.maze[ny][nx] === 1) {
                    neighbors.push([nx, ny, dx, dy]);
                }
            }

            if (neighbors.length > 0) {
                // 랜덤하게 이웃 선택
                const [nx, ny, dx, dy] = neighbors[Math.floor(Math.random() * neighbors.length)];

                // 현재 셀과 선택된 이웃 사이의 벽 제거
                this.maze[y + dy / 2][x + dx / 2] = 0;
                this.maze[ny][nx] = 0;

                stack.push([nx, ny]);
            } else {
                stack.pop();
            }
        }

        return this.maze;
    }
}

/**
 * 경로 탐색 클래스
 * BFS(너비 우선 탐색) 알고리즘을 사용하여 최단 경로를 찾습니다.
 */
class PathFinder {
    constructor(maze) {
        this.maze = maze;
        this.size = maze.length;
    }

    findPath(startX, startY, endX, endY) {
        // BFS로 최단 경로 찾기
        const queue = [[startX, startY, []]];
        const visited = new Set();
        visited.add(`${startX},${startY}`);

        const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]];
        const exploredCells = [];

        while (queue.length > 0) {
            const [x, y, path] = queue.shift();
            const newPath = [...path, [x, y]];

            if (x === endX && y === endY) {
                return { path: newPath, explored: exploredCells };
            }

            for (const [dx, dy] of directions) {
                const nx = x + dx;
                const ny = y + dy;
                const key = `${nx},${ny}`;

                if (nx >= 0 && nx < this.size &&
                    ny >= 0 && ny < this.size &&
                    this.maze[ny][nx] === 0 &&
                    !visited.has(key)) {
                    visited.add(key);
                    queue.push([nx, ny, newPath]);
                    exploredCells.push([nx, ny]);
                }
            }
        }

        return { path: [], explored: exploredCells };
    }
}

/**
 * 미로 시뮬레이션 메인 클래스
 * 미로 생성, 경로 탐색, 애니메이션을 관리합니다.
 */
class MazeSimulation {
    constructor() {
        this.size = 15;
        this.maze = null;
        this.path = [];
        this.explored = [];
        this.isRunning = false;
        this.speed = 100;

        this.setupEventListeners();
        this.generateNewMaze();
    }

    setupEventListeners() {
        document.getElementById('generateBtn').addEventListener('click', () => {
            this.generateNewMaze();
        });

        document.getElementById('solveBtn').addEventListener('click', () => {
            if (!this.isRunning) {
                this.solveMaze();
            }
        });

        document.getElementById('resetBtn').addEventListener('click', () => {
            this.generateNewMaze();
        });

        document.getElementById('mazeSize').addEventListener('change', (e) => {
            this.size = parseInt(e.target.value);
            this.generateNewMaze();
        });

        document.getElementById('speed').addEventListener('change', (e) => {
            this.speed = parseInt(e.target.value);
        });
    }

    generateNewMaze() {
        this.isRunning = false;
        const generator = new MazeGenerator(this.size);
        this.maze = generator.generate();
        this.renderMaze();
        this.updateStatus('새 미로가 생성되었습니다! 시작 버튼을 눌러주세요.');
    }

    renderMaze() {
        const mazeElement = document.getElementById('maze');
        mazeElement.innerHTML = '';

        const cellSize = Math.max(20, Math.min(40, 600 / this.size));
        mazeElement.style.display = 'grid';
        mazeElement.style.gridTemplateColumns = `repeat(${this.size}, ${cellSize}px)`;
        mazeElement.style.gap = '1px';

        for (let y = 0; y < this.size; y++) {
            for (let x = 0; x < this.size; x++) {
                const cell = document.createElement('div');
                cell.id = `cell-${x}-${y}`;
                cell.className = 'cell';
                cell.style.width = `${cellSize}px`;
                cell.style.height = `${cellSize}px`;

                if (this.maze[y][x] === 1) {
                    cell.classList.add('bg-gray-900', 'border', 'border-gray-700');
                } else {
                    cell.classList.add('bg-white');
                }

                // 시작점 (좌상단)
                if (x === 1 && y === 1) {
                    cell.classList.remove('bg-white');
                    cell.classList.add('bg-green-500');
                }

                // 출구 (우하단)
                if (x === this.size - 2 && y === this.size - 2) {
                    cell.classList.remove('bg-white');
                    cell.classList.add('bg-red-500');
                }

                mazeElement.appendChild(cell);
            }
        }
    }

    async solveMaze() {
        this.isRunning = true;
        this.updateStatus('쥐가 출구를 찾고 있습니다...');

        const startX = 1;
        const startY = 1;
        const endX = this.size - 2;
        const endY = this.size - 2;

        const pathFinder = new PathFinder(this.maze);
        const result = pathFinder.findPath(startX, startY, endX, endY);

        if (result.path.length === 0) {
            this.updateStatus('출구를 찾을 수 없습니다!');
            this.isRunning = false;
            return;
        }

        // 탐색 과정 표시
        for (const [x, y] of result.explored) {
            if ((x === startX && y === startY) || (x === endX && y === endY)) continue;

            const cell = document.getElementById(`cell-${x}-${y}`);
            if (cell) {
                cell.classList.remove('bg-white');
                cell.classList.add('bg-blue-500');
            }
            await this.sleep(this.speed / 10);
        }

        // 최종 경로 표시
        await this.sleep(300);
        for (const [x, y] of result.path) {
            if ((x === startX && y === startY) || (x === endX && y === endY)) continue;

            const cell = document.getElementById(`cell-${x}-${y}`);
            if (cell) {
                cell.classList.remove('bg-blue-500');
                cell.classList.add('bg-yellow-400');
            }
        }

        // 쥐 이동 애니메이션
        await this.sleep(500);
        await this.animateMouse(result.path);

        this.updateStatus(`출구를 찾았습니다! (총 ${result.path.length}칸 이동)`);
        this.isRunning = false;
    }

    async animateMouse(path) {
        for (let i = 0; i < path.length; i++) {
            const [x, y] = path[i];
            const cell = document.getElementById(`cell-${x}-${y}`);

            if (cell) {
                // 이전 쥐 제거
                if (i > 0) {
                    const [prevX, prevY] = path[i - 1];
                    const prevCell = document.getElementById(`cell-${prevX}-${prevY}`);
                    if (prevCell) {
                        prevCell.innerHTML = '';
                    }
                }

                // 쥐 추가
                cell.innerHTML = '<div class="mouse text-2xl flex items-center justify-center h-full">🐭</div>';
                await this.sleep(this.speed);
            }
        }
    }

    updateStatus(message) {
        document.getElementById('status').textContent = message;
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// 시뮬레이션 시작
window.addEventListener('DOMContentLoaded', () => {
    new MazeSimulation();
});
