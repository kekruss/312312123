const net = require('net');
const { createZMOParser, createZMOSerializer } = require('zmo');

class GameServer {
    constructor() {
        this.server = net.createServer();
        this.parser = createZMOParser();
        this.serializer = createZMOSerializer();
        this.currentRange = null;
        this.min = 0;
        this.max = 0;
        this.currentGuess = 0;
        this.setupServer();
    }

    setupServer() {
        this.server.on('connection', (socket) => {
            console.log('Клиент подключился');
            
            socket.on('data', (data) => {
                try {
                    const message = this.parser.decode(data.toString());
                    this.handleMessage(message, socket);
                } catch (error) {
                    console.error('Ошибка парсинга сообщения:', error);
                }
            });

            socket.on('close', () => {
                console.log('Клиент отключился');
            });

            socket.on('error', (error) => {
                console.error('Ошибка сокета:', error);
            });
        });

        this.server.on('error', (error) => {
            console.error('Ошибка сервера:', error);
        });
    }

    handleMessage(message, socket) {
        console.log('Получено от клиента:', message);

        if (message.range) {
            this.handleRange(message.range, socket);
        } else if (message.hint) {
            this.handleHint(message.hint, socket);
        }
    }

    handleRange(rangeStr, socket) {
        const [min, max] = rangeStr.split('-').map(Number);
        this.min = min;
        this.max = max;
        this.currentRange = rangeStr;
        console.log(`Диапазон установлен: ${min}-${max}`);
        this.currentGuess = Math.floor((min + max) / 2);
        this.sendGuess(socket);
    }

    handleHint(hint, socket) {
        console.log(`Получена подсказка: ${hint}`);

        if (hint === 'more') {
            this.min = this.currentGuess + 1;
        } else if (hint === 'less') {
            this.max = this.currentGuess - 1;
        }

        if (this.min > this.max) {
            console.error('Ошибка: несоответствие в диапазоне');
            return;
        }

        this.currentGuess = Math.floor((this.min + this.max) / 2);
        this.sendGuess(socket);
    }

    sendGuess(socket) {
        const message = { answer: this.currentGuess };
        const encodedMessage = this.serializer.encode(message);
        socket.write(encodedMessage);
        console.log(`Отправлено клиенту: ${JSON.stringify(message)}`);
    }

    start(port = 3000) {
        this.server.listen(port, () => {
            console.log('Готов к игре...');
            console.log(`Сервер запущен на порту ${port}`);
        });
    }
}

const gameServer = new GameServer();
gameServer.start(3000);