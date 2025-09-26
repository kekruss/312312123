const net = require('net');
const { createZMOParser, createZMOSerializer } = require('zmo');

class GameClient {
    constructor(host = 'localhost', port = 3000) {
        this.host = host;
        this.port = port;
        this.secretNumber = 0;
        this.min = 0;
        this.max = 0;
        this.parser = createZMOParser();
        this.serializer = createZMOSerializer();
        this.gameOver = false;
    }

    start(min, max) {
        this.min = parseInt(min);
        this.max = parseInt(max);
        
        if (isNaN(this.min) || isNaN(this.max) || this.min >= this.max) {
            console.error('Ошибка: неверный диапазон чисел');
            process.exit(1);
        }

        this.secretNumber = Math.floor(Math.random() * (this.max - this.min + 1)) + this.min;
        console.log(`Загадано число в диапазоне ${this.min}-${this.max}`);
        console.log(`Секретное число: ${this.secretNumber}`);

        this.connectToServer();
    }

    connectToServer() {
        const socket = net.createConnection({
            host: this.host,
            port: this.port
        });

        socket.on('connect', () => {
            console.log('Подключено к серверу');
            const rangeMessage = { range: `${this.min}-${this.max}` };
            const encodedMessage = this.serializer.encode(rangeMessage);
            socket.write(encodedMessage);
            console.log(`Отправлено серверу: ${JSON.stringify(rangeMessage)}`);
        });

        socket.on('data', (data) => {
            try {
                const message = this.parser.decode(data.toString());
                this.handleServerMessage(message, socket);
            } catch (error) {
                console.error('Ошибка парсинга сообщения:', error);
            }
        });

        socket.on('close', () => {
            console.log('Соединение с сервером закрыто');
            if (!this.gameOver) {
                console.log('Игра прервана');
            }
        });

        socket.on('error', (error) => {
            console.error('Ошибка соединения:', error);
        });
    }

    handleServerMessage(message, socket) {
        console.log(`Получено от сервера: ${JSON.stringify(message)}`);

        if (message.answer !== undefined) {
            const serverGuess = message.answer;
            
            if (serverGuess === this.secretNumber) {
                console.log('🎉 Сервер угадал число! Игра окончена.');
                this.gameOver = true;
                socket.end();
            } else if (serverGuess < this.secretNumber) {
                console.log(`Подсказка: больше (${serverGuess} < ${this.secretNumber})`);
                this.sendHint('more', socket);
            } else {
                console.log(`Подсказка: меньше (${serverGuess} > ${this.secretNumber})`);
                this.sendHint('less', socket);
            }
        }
    }

    sendHint(hint, socket) {
        const hintMessage = { hint: hint };
        const encodedMessage = this.serializer.encode(hintMessage);
        socket.write(encodedMessage);
        console.log(`Отправлено серверу: ${JSON.stringify(hintMessage)}`);
    }
}

const args = process.argv.slice(2);

if (args.length < 2) {
    console.log('Использование: node game-client.js <min> <max>');
    console.log('Пример: node game-client.js 1 100');
    process.exit(1);
}

const [min, max] = args;
const gameClient = new GameClient();
gameClient.start(min, max);