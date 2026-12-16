
        window.addEventListener('DOMContentLoaded', () => {
            if (typeof openSoftwareLiveApp === 'function') {
                openSoftwareLiveApp('terminal');
                // run a demo health check in the terminal to display live telemetry
                setTimeout(() => {
                    if (typeof runTerminalCmd === 'function') {
                        runTerminalCmd('health');
                    }
                }, 300);
            }
        });
    