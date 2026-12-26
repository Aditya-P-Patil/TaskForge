const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');

const BASE_URL = 'http://127.0.0.1:8081';
const CLIENT_ORIGIN = 'http://localhost:8081';


function compose(...args) {
    const result = spawnSync(
        'docker',
        ['compose', '--env-file', '.env.docker', ...args],
        {
            encoding: 'utf8',
            timeout: 20000
        }
    );

    if (result.error) {
        throw result.error;
    }

    if (result.status !== 0) {
        throw new Error(
            result.stderr.trim() || 'Docker command failed'
        );
    }

    return result.stdout.trim();
}


async function request(path, expectedStatus, options = {}) {
    const response = await fetch(`${BASE_URL}${path}`, {
        ...options,
        signal: AbortSignal.timeout(10000)
    });

    assert.equal(
        response.status,
        expectedStatus,
        `Unexpected HTTP status for ${path}`
    );

    const body = await response.text();

    console.log(
        `PASS: ${options.method || 'GET'} ${path} -> ${response.status}`
    );

    return body;
}


async function checkWebSocket() {
    const socket = new WebSocket(
        'ws://127.0.0.1:8081/socket.io/?EIO=4&transport=websocket'
    );

    let timer;

    try {
        await new Promise((resolve, reject) => {
            timer = setTimeout(() => {
                reject(new Error('WebSocket handshake timed out'));
            }, 10000);

            socket.addEventListener('error', () => {
                reject(new Error('WebSocket connection failed'));
            }, { once: true });

            socket.addEventListener('message', event => {
                try {
                    const packet = String(event.data);

                    assert.ok(packet.startsWith('0'));

                    const handshake = JSON.parse(packet.slice(1));

                    assert.ok(handshake.sid);

                    resolve();
                } catch (error) {
                    reject(error);
                }
            }, { once: true });
        });

        console.log('PASS: WebSocket transport handshake');

    } finally {
        clearTimeout(timer);

        if (socket.readyState < WebSocket.CLOSING) {
            socket.close();
        }
    }
}


async function checkWorker() {
    const output = compose(
        'exec', '-T', 'worker',
        'node',
        'dist/scripts/enqueueWorkspaceSummary.js',
        '--retry-probe', '1'
    );

    const match = output.match(
        /Job queued successfully:\s*(\d+)/
    );

    assert.ok(match, 'Could not identify the queued job');

    const jobId = match[1];

    console.log(`Queued retry probe: ${jobId}`);

    for (let attempt = 0; attempt < 15; attempt++) {

        const job = JSON.parse(compose(
            'exec', '-T', 'worker',
            'node',
            'dist/scripts/inspectWorkspaceJob.js',
            jobId
        ));

        if (job.state === 'completed') {
            assert.equal(job.name, 'retry-probe');
            assert.equal(job.attemptsMade, 2);
            assert.equal(job.result.successful, true);
            assert.equal(job.result.simulatedFailures, 1);
            assert.equal(job.result.attempt, 2);

            console.log(
                'PASS: Background job retry and completion'
            );

            return;
        }

        if (job.state === 'failed') {
            throw new Error('Background job permanently failed');
        }

        await sleep(2000);
    }

    throw new Error('Background job did not complete in time');
}


async function main() {
    console.log('\nStarting TaskForge Docker smoke tests...\n');

    // Nginx health
    const health = await request('/healthz', 200);

    assert.equal(health.trim(), 'ok');

    // Frontend and SPA route
    await request('/', 200);

    await request('/dashboard', 200);

    // API and dependencies
    for (const path of [
        '/api/health',
        '/api/health/db',
        '/api/health/redis'
    ]) {
        const body = JSON.parse(await request(path, 200));

        assert.equal(body.success, true);
    }

    // Unknown API route
    const notFound = JSON.parse(
        await request('/api/nonexistent', 404)
    );

    assert.equal(notFound.code, 'ROUTE_NOT_FOUND');

    // Authentication enforcement
    const unauthorized = JSON.parse(
        await request('/api/auth/me', 401)
    );

    assert.equal(unauthorized.code, 'UNAUTHORIZED');

    // Origin validation
    const invalidOrigin = JSON.parse(
        await request('/api/auth/refresh', 403, {
            method: 'POST',
            headers: {
                Origin: 'https://example.com'
            }
        })
    );

    assert.equal(invalidOrigin.code, 'INVALID_ORIGIN');

    // Socket.IO polling handshake
    const polling = await request(
        '/socket.io/?EIO=4&transport=polling',
        200,
        {
            headers: {
                Origin: CLIENT_ORIGIN
            }
        }
    );

    assert.ok(polling.startsWith('0'));

    const handshake = JSON.parse(polling.slice(1));

    assert.ok(handshake.sid);
    assert.ok(handshake.upgrades.includes('websocket'));

    // Socket.IO origin enforcement
    await request(
        '/socket.io/?EIO=4&transport=polling',
        403,
        {
            headers: {
                Origin: 'https://example.com'
            }
        }
    );

    // Real WebSocket connection
    await checkWebSocket();

    // Internal API and worker readiness
    for (const [service, port] of [
        ['api', 5000],
        ['worker', 5001]
    ]) {
        const output = compose(
            'exec', '-T', service,
            'node', '-e',
            `fetch('http://127.0.0.1:${port}/health/ready')
                .then(async r => {
                    if (!r.ok) process.exit(1);
                    console.log(await r.text());
                })
                .catch(() => process.exit(1))`
        );

        assert.equal(JSON.parse(output).status, 'ready');

        console.log(`PASS: ${service} readiness`);
    }

    // BullMQ background job
    await checkWorker();

    console.log('\nAll Docker smoke tests passed!\n');
}


main().catch(error => {
    console.error('\nDocker smoke tests failed:');
    console.error(error.message);

    process.exitCode = 1;
});