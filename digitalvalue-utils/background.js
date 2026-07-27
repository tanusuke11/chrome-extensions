const REPO_URL_PATTERN = /^https:\/\/dev\.azure\.com\/([^/]+)\/([^/]+)\/_git\/([^/]+)(?:\/.*)?$/;

chrome.runtime.onInstalled.addListener(startUp);
chrome.runtime.onStartup.addListener(startUp);
chrome.contextMenus.onClicked.addListener((info, tab) => {
    dispatch(info.menuItemId, tab);
});
chrome.action.onClicked.addListener((tab) => {
    dispatch('azuredevops-repo-sshclone', tab);
});

async function startUp() {
    try {
        await chrome.contextMenus.removeAll();
        chrome.contextMenus.create({
            id: 'azuredevops-repo-sshclone',
            title: 'AzureDevOps / SSH Clone URLをコピー',
            contexts: ['all'],
        });
        chrome.contextMenus.create({
            id: 'azuredevops-repo-open-pipeline',
            title: 'AzureDevOps / Pipeline画面を開く',
            contexts: ['all'],
        });
    } catch (e) {}
}

function dispatch(menuItemId, tab) {
    switch (menuItemId) {
        case 'azuredevops-repo-sshclone':
            execute(menuItemId, tab, tab.url);
            break;
        case 'azuredevops-repo-open-pipeline':
            openPipeline(tab);
            break;
    }
}

function openPipeline(tab) {
    const match = tab.url.match(REPO_URL_PATTERN);
    if (!match) {
        execute('azuredevops-repo-open-pipeline', tab, tab.url);
        return;
    }
    const [, org, project, repo] = match;
    const pipelineUrl = `https://dev.azure.com/${org}/${project}/_build?definitionScope=${encodeURIComponent('\\' + repo)}`;
    chrome.tabs.create({ url: pipelineUrl });
}

function execute(menuItemId, tab, url) {
    try {
        chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: injectedFunctions,
            args: [menuItemId, url],
        });
    } catch (e) {}
}

function injectedFunctions(menuItemId, url) {
    function mapper(menuItemId, url) {
        document.body.click();
        switch (menuItemId) {
            case 'azuredevops-repo-sshclone': {
                const match = url.match(
                    /^https:\/\/dev\.azure\.com\/([^/]+)\/([^/]+)\/_git\/([^/]+)(?:\/.*)?$/
                );
                if (!match) {
                    showDialog(
                        'AzureDevOpsのRepos画面ではありません',
                        'AzureDevOpsはこちら',
                        'https://azure.microsoft.com/ja-jp/products/devops/'
                    );
                    break;
                }
                const [, org, project, repo] = match;
                const sshCloneUrl = `git@ssh.dev.azure.com:v3/${org}/${project}/${repo}`;
                navigator.clipboard.writeText(sshCloneUrl);
                showDialog('SSH Clone URLをコピーしました', sshCloneUrl, null);
                break;
            }
            case 'azuredevops-repo-open-pipeline':
                showDialog(
                    'AzureDevOpsのRepos画面ではありません',
                    'AzureDevOpsはこちら',
                    'https://azure.microsoft.com/ja-jp/products/devops/'
                );
                break;
        }
    }

    function showDialog(title, text, link) {
        const atag =
            text && link
                ? `<a style="
            display:block;
            color:#0cf;
            width:90%;
            white-space:nowrap;
            word-break:break-all;
            overflow:hidden;
            text-align:center;
            text-overflow:ellipsis;
            "
            href="${link}"
            target="_blank"
        >${text}</a>
        `
                : `<span style="
            display:block;
            width:90%;
            white-space:nowrap;
            word-break:break-all;
            overflow:hidden;
            text-align:center;
            text-overflow:ellipsis;
        ">${text ?? ''}</span>`;

        document.body.insertAdjacentHTML(
            'beforeend',
            `<div id="dialog-digitalvalue-utils" style="
                position:fixed;
                display:flex;
                flex-direction:column;
                justify-content:center;
                align-items:center;
                width:320px;
                height:80px;
                padding:10px 20px;
                top:0;
                right:0;
                left:0;
                bottom:100px;
                margin:auto;
                color:white;
                background-color:#555;
                box-shadow:0 0 3px #aaa;
                opacity:0;
                transition:0.4s;
                border-radius:8px;
                transform:translateY(8px);
                z-index:2147483647;
            ">
                <div style="padding-bottom:4px;">${title}</div>
                ${atag}
            </div>`
        );
        setTimeout(() => {
            document.getElementById('dialog-digitalvalue-utils').style.opacity = 0.85;
            document.getElementById('dialog-digitalvalue-utils').style.transform = 'translateY(0px)';
        }, 100);
        setTimeout(() => {
            document.getElementById('dialog-digitalvalue-utils').style.opacity = 0;
            document.getElementById('dialog-digitalvalue-utils').style.transform = 'translateY(8px)';
        }, 2000);
        setTimeout(() => {
            document.getElementById('dialog-digitalvalue-utils').remove();
        }, 2200);
    }
    return mapper(menuItemId, url);
}
