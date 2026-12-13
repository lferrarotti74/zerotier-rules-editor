const express = require('express');
const bodyParser = require('body-parser');
const path = require('node:path');
const compiler = require('./rule-compiler');

const app = express();
const PORT = process.env.PORT || 5000;

// Do not advertise the framework in responses
app.disable('x-powered-by');

app.use(bodyParser.json());
app.use(bodyParser.text({ type: 'text/*' }));

// Dynamic configuration endpoint for Runtime Environment Variables
// This allows Docker containers to override settings without rebuilding
app.get('/config.js', (req, res) => {
    const config = {
        defaultPolicy: process.env.DEFAULT_POLICY || process.env.VITE_DEFAULT_POLICY || '',
        version: process.env.APP_VERSION || '' // Allow runtime override
    };
    res.setHeader('Content-Type', 'application/javascript');
    res.send(`window.__RUNTIME_CONFIG__ = ${JSON.stringify(config)};`);
});

// Health check endpoint for Docker
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Serve static files from the React app
app.use(express.static(path.join(__dirname, 'public')));

// API to compile/validate rules
app.post('/api/compile', (req, res) => {
    try {
        const source = typeof req.body === 'string' ? req.body : req.body?.script;
        
        if (typeof source !== 'string' || !source) {
            return res.status(400).json({ success: false, error: "No rule script provided" });
        }

        const rules = [];
        const caps = {};
        const tags = {};

        // compile(src, rules, caps, tags) -> returns null on success, or [line, col, msg] on error
        const error = compiler.compile(source, rules, caps, tags);

        if (error) {
            // Error format: [line, col, message]
            return res.status(400).json({
                success: false,
                error: {
                    line: error[0],
                    column: error[1],
                    message: error[2]
                }
            });
        }

        res.json({
            success: true,
            result: {
                rules,
                capabilities: caps,
                tags
            }
        });

    } catch (e) {
        console.error("Compilation error:", e);
        res.status(500).json({ success: false, error: { message: "Internal server error during compilation" } });
    }
});

app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
