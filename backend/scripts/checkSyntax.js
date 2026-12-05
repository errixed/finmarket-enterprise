import {
    readdirSync
} from "node:fs";

import {
    join,
    resolve
} from "node:path";

import {
    spawnSync
} from "node:child_process";

function getJavaScriptFiles(directory) {
    const entries = readdirSync(
        directory,
        {
            withFileTypes: true
        }
    );

    const files = [];

    for (const entry of entries) {
        const path = join(
            directory,
            entry.name
        );

        if (entry.isDirectory()) {
            files.push(
                ...getJavaScriptFiles(path)
            );

            continue;
        }

        if (
            entry.isFile() &&
            path.endsWith(".js")
        ) {
            files.push(path);
        }
    }

    return files;
}

const directories = [
    "src",
    "scripts",
    "tests"
];

const files = directories.flatMap(directory =>
    getJavaScriptFiles(
        resolve(directory)
    )
);

let failures = 0;

for (const file of files) {
    const result = spawnSync(
        process.execPath,
        [
            "--check",
            file
        ],
        {
            stdio: "inherit"
        }
    );

    if (result.status !== 0) {
        failures += 1;

        console.error(
            `Syntax validation failed: ${file}`
        );
    }
}

console.log(
    `JavaScript syntax validation: ${files.length - failures}/${files.length} passed.`
);

if (failures > 0) {
    process.exitCode = 1;
}