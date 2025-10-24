/**
 * 미로 생성기 클래스
 * Recursive Backtracking 알고리즘을 사용하여 미로를 생성합니다.
 */
class MazeGenerator {
    constructor(size, difficulty = 'medium') {
        this.size = size;
        this.difficulty = difficulty;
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
                // 난이도에 따라 선택 방식 조정
                let selectedNeighbor;
                if (this.difficulty === 'easy') {
                    // 쉬움: 더 직선적인 경로 선호
                    selectedNeighbor = neighbors[0];
                } else if (this.difficulty === 'expert') {
                    // 전문가: 최대한 복잡하게
                    selectedNeighbor = neighbors[neighbors.length - 1];
                } else {
                    // 보통/어려움: 랜덤
                    selectedNeighbor = neighbors[Math.floor(Math.random() * neighbors.length)];
                }

                const [nx, ny, dx, dy] = selectedNeighbor;

                // 현재 셀과 선택된 이웃 사이의 벽 제거
                this.maze[y + dy / 2][x + dx / 2] = 0;
                this.maze[ny][nx] = 0;

                stack.push([nx, ny]);
            } else {
                stack.pop();
            }
        }

        // 난이도에 따라 추가 통로 생성
        this.addExtraPaths();

        return this.maze;
    }

    addExtraPaths() {
        const extraPathsCount = {
            'easy': Math.floor(this.size * 2),
            'medium': Math.floor(this.size * 1),
            'hard': Math.floor(this.size * 0.5),
            'expert': 0
        }[this.difficulty];

        for (let i = 0; i < extraPathsCount; i++) {
            const x = Math.floor(Math.random() * (this.size - 2)) + 1;
            const y = Math.floor(Math.random() * (this.size - 2)) + 1;
            if (this.maze[y][x] === 1) {
                this.maze[y][x] = 0;
            }
        }
    }
}

/**
 * 실시간 경로 탐색 클래스
 * BFS 알고리즘을 단계별로 실행하여 쥐가 실시간으로 탐색하는 것처럼 보이게 합니다.
 */
class RealtimePathFinder {
    constructor(maze, onStep) {
        this.maze = maze;
        this.size = maze.length;
        this.onStep = onStep; // 각 단계마다 호출되는 콜백
        this.queue = [];
        this.visited = new Set();
        this.parent = new Map();
        this.directions = [[0, -1], [1, 0], [0, 1], [-1, 0]];
        this.stats = {
            cellsVisited: 0,
            backtrackCount: 0,
            pathLength: 0,
            timeElapsed: 0
        };
    }

    async findPath(startX, startY, endX, endY, speed) {
        const startTime = Date.now();

        this.queue.push([startX, startY]);
        this.visited.add(`${startX},${startY}`);
        this.parent.set(`${startX},${startY}`, null);

        let found = false;
        let currentPos = null;

        while (this.queue.length > 0 && !found) {
            const [x, y] = this.queue.shift();
            currentPos = [x, y];

            // 현재 위치로 쥐 이동
            await this.onStep({
                type: 'move',
                position: [x, y],
                isExploring: true
            });

            this.stats.cellsVisited++;

            // 목표 도달
            if (x === endX && y === endY) {
                found = true;
                break;
            }

            // 인접 셀 탐색
            for (const [dx, dy] of this.directions) {
                const nx = x + dx;
                const ny = y + dy;
                const key = `${nx},${ny}`;

                if (nx >= 0 && nx < this.size &&
                    ny >= 0 && ny < this.size &&
                    this.maze[ny][nx] === 0 &&
                    !this.visited.has(key)) {

                    this.visited.add(key);
                    this.queue.push([nx, ny]);
                    this.parent.set(key, [x, y]);

                    // 탐색 중인 셀 표시
                    await this.onStep({
                        type: 'explore',
                        position: [nx, ny]
                    });
                }
            }

            await this.sleep(speed / 10);
        }

        this.stats.timeElapsed = Date.now() - startTime;

        if (!found) {
            return { success: false, path: [], stats: this.stats };
        }

        // 최종 경로 재구성
        const path = this.reconstructPath(startX, startY, endX, endY);
        this.stats.pathLength = path.length;
        this.stats.backtrackCount = this.stats.cellsVisited - this.stats.pathLength;

        // 최종 경로 표시
        await this.sleep(300);
        for (const [x, y] of path) {
            await this.onStep({
                type: 'finalPath',
                position: [x, y]
            });
            await this.sleep(50);
        }

        // 최종 경로를 따라 쥐 이동
        await this.sleep(500);
        for (const [x, y] of path) {
            await this.onStep({
                type: 'finalMove',
                position: [x, y]
            });
            await this.sleep(speed);
        }

        return { success: true, path, stats: this.stats };
    }

    reconstructPath(startX, startY, endX, endY) {
        const path = [];
        let current = `${endX},${endY}`;

        while (current) {
            const [x, y] = current.split(',').map(Number);
            path.unshift([x, y]);
            const parent = this.parent.get(current);
            if (!parent) break;
            current = `${parent[0]},${parent[1]}`;
        }

        return path;
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

/**
 * 미로 시뮬레이션 메인 클래스
 * 미로 생성, 경로 탐색, 애니메이션, 통계를 관리합니다.
 */
class MazeSimulation {
    constructor() {
        this.size = 15;
        this.difficulty = 'medium';
        this.maze = null;
        this.isRunning = false;
        this.speed = 100;
        this.currentMouse = null;
        this.stats = null;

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

        document.getElementById('difficulty').addEventListener('change', (e) => {
            this.difficulty = e.target.value;
            this.generateNewMaze();
        });

        document.getElementById('speed').addEventListener('change', (e) => {
            this.speed = parseInt(e.target.value);
        });
    }

    generateNewMaze() {
        this.isRunning = false;
        const generator = new MazeGenerator(this.size, this.difficulty);
        this.maze = generator.generate();
        this.renderMaze();
        this.resetStats();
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
                    cell.classList.add('bg-gray-900', 'border', 'border-gray-700', 'wall');
                } else {
                    cell.classList.add('bg-white');
                }

                // 시작점 (좌상단)
                if (x === 1 && y === 1) {
                    cell.classList.remove('bg-white');
                    cell.classList.add('bg-green-500', 'start-point');
                }

                // 출구 (우하단)
                if (x === this.size - 2 && y === this.size - 2) {
                    cell.classList.remove('bg-white');
                    cell.classList.add('bg-red-500', 'exit-point');
                }

                mazeElement.appendChild(cell);
            }
        }
    }

    async solveMaze() {
        this.isRunning = true;
        this.updateStatus('🐭 쥐가 실시간으로 출구를 탐색하고 있습니다...');

        const startX = 1;
        const startY = 1;
        const endX = this.size - 2;
        const endY = this.size - 2;

        const pathFinder = new RealtimePathFinder(this.maze, async (step) => {
            await this.handlePathFindingStep(step, startX, startY, endX, endY);
        });

        const result = await pathFinder.findPath(startX, startY, endX, endY, this.speed);

        if (!result.success) {
            this.updateStatus('❌ 출구를 찾을 수 없습니다!');
            this.isRunning = false;
            return;
        }

        this.stats = result.stats;
        this.updateStats(result.stats);
        this.updateStatus(`✅ 출구를 찾았습니다! 최적 경로: ${result.stats.pathLength}칸`);
        this.isRunning = false;
    }

    async handlePathFindingStep(step, startX, startY, endX, endY) {
        const [x, y] = step.position;
        const cell = document.getElementById(`cell-${x}-${y}`);

        if (!cell) return;

        const isStart = (x === startX && y === startY);
        const isEnd = (x === endX && y === endY);

        switch (step.type) {
            case 'explore':
                if (!isStart && !isEnd) {
                    cell.classList.remove('bg-white');
                    cell.classList.add('bg-blue-400', 'exploring');
                }
                break;

            case 'move':
                if (step.isExploring) {
                    // 이전 쥐 위치 제거
                    if (this.currentMouse) {
                        const [prevX, prevY] = this.currentMouse;
                        const prevCell = document.getElementById(`cell-${prevX}-${prevY}`);
                        if (prevCell && !isStart) {
                            prevCell.innerHTML = '';
                        }
                    }

                    // 현재 위치에 쥐 표시
                    cell.innerHTML = '<div class="mouse text-2xl flex items-center justify-center h-full">🐭</div>';
                    this.currentMouse = [x, y];
                }
                break;

            case 'finalPath':
                if (!isStart && !isEnd) {
                    cell.classList.remove('bg-blue-400', 'bg-blue-500');
                    cell.classList.add('bg-yellow-400', 'final-path');
                }
                break;

            case 'finalMove':
                // 최종 경로 이동 시 쥐 제거 및 추가
                if (this.currentMouse) {
                    const [prevX, prevY] = this.currentMouse;
                    const prevCell = document.getElementById(`cell-${prevX}-${prevY}`);
                    if (prevCell) {
                        prevCell.innerHTML = '';
                    }
                }

                cell.innerHTML = '<div class="mouse text-2xl flex items-center justify-center h-full">🐭</div>';
                this.currentMouse = [x, y];
                break;
        }
    }

    resetStats() {
        this.updateStats({
            cellsVisited: 0,
            backtrackCount: 0,
            pathLength: 0,
            timeElapsed: 0
        });
    }

    updateStats(stats) {
        document.getElementById('stat-visited').textContent = stats.cellsVisited;
        document.getElementById('stat-backtrack').textContent = stats.backtrackCount;
        document.getElementById('stat-path').textContent = stats.pathLength;
        document.getElementById('stat-time').textContent = (stats.timeElapsed / 1000).toFixed(2) + 's';

        const efficiency = stats.pathLength > 0
            ? ((stats.pathLength / stats.cellsVisited) * 100).toFixed(1)
            : 0;
        document.getElementById('stat-efficiency').textContent = efficiency + '%';
    }

    updateStatus(message) {
        const statusElement = document.getElementById('status');
        statusElement.textContent = message;

        if (message.includes('✅')) {
            statusElement.classList.add('success-message');
            setTimeout(() => {
                statusElement.classList.remove('success-message');
            }, 600);
        }
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// 시뮬레이션 시작
window.addEventListener('DOMContentLoaded', () => {
    new MazeSimulation();
});
