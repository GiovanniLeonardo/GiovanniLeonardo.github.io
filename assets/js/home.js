const username = "GiovanniLeonardo";
const pageSize = 100;
const liveAppRepositories = new Set([
    "bible",
    "doorwise",
    "oncall",
    "budget",
    "lenscalc",
    "fitness",
    "transcription",
    "sweep",
    "core",
    "GEV",
    "translate",
    "Workouts",
    "workout",
    "landingpage",
    "GiovanniLeonardo.github.io",
    "gio.github.io",
    "calc",
    "discount",
    "travel",
    "projects",
    "TQL",
    "Basic-Portfolio",
    "RFQ",
    "OPC",
    "responsive-portfolio",
]);
const repoGrid = document.querySelector("#repo-grid");
const repoCount = document.querySelector("#repo-count");
const repoSearch = document.querySelector("#repo-search");
const repoMessage = document.querySelector("#repo-message");
const retryButton = document.querySelector("#retry-button");
let repositories = [];

function getLiveAppUrl(repository) {
    const homepage = repository.homepage?.trim();
    if (homepage && !/^https?:\/\/(www\.)?github\.com\//i.test(homepage)) {
        return homepage;
    }

    if (!liveAppRepositories.has(repository.name)) {
        return null;
    }

    if (repository.name === `${username}.github.io`) {
        return "https://gioleonardo.com/";
    }

    return `https://gioleonardo.com/${encodeURIComponent(repository.name)}/`;
}

function formatCount(value) {
    return new Intl.NumberFormat(undefined, { notation: "compact" }).format(value);
}

function formatDate(value) {
    return new Intl.DateTimeFormat(undefined, { month: "short", year: "numeric" }).format(new Date(value));
}

function createRepositoryCard(repository) {
    const liveAppUrl = getLiveAppUrl(repository);
    const destination = liveAppUrl || repository.html_url;
    const actionLabel = liveAppUrl ? "Try the live app" : "View repository";
    const card = document.createElement("a");
    card.className = "repo-card";
    card.href = destination;
    card.target = "_blank";
    card.rel = "noreferrer";
    card.setAttribute("aria-label", `${repository.name}: ${actionLabel}`);

    const top = document.createElement("div");
    top.className = "repo-card-top";

    const name = document.createElement("span");
    name.className = "repo-name";
    name.textContent = repository.name;

    const arrow = document.createElement("span");
    arrow.className = "repo-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    top.append(name, arrow);

    const description = document.createElement("p");
    description.className = "repo-description";
    description.textContent = repository.description || "A little idea, made real.";
    if (!repository.description) description.classList.add("empty-description");

    const action = document.createElement("span");
    action.className = "repo-action";
    action.textContent = `${actionLabel} →`;

    const meta = document.createElement("div");
    meta.className = "repo-meta";

    if (repository.language) {
        const language = document.createElement("span");
        language.className = "repo-language";
        const dot = document.createElement("span");
        dot.className = "language-dot";
        dot.setAttribute("aria-hidden", "true");
        language.append(dot, document.createTextNode(repository.language));
        meta.append(language);
    }

    const stars = document.createElement("span");
    stars.textContent = `★ ${formatCount(repository.stargazers_count)}`;
    meta.append(stars);

    const updated = document.createElement("span");
    updated.className = "repo-updated";
    updated.textContent = `Updated ${formatDate(repository.updated_at)}`;
    meta.append(updated);

    card.append(top, description, action, meta);
    return card;
}

function renderRepositories() {
    const query = repoSearch.value.trim().toLocaleLowerCase();
    const visibleRepositories = repositories.filter((repository) => {
        const searchableText = `${repository.name} ${repository.description || ""} ${repository.language || ""}`.toLocaleLowerCase();
        return searchableText.includes(query);
    });

    repoGrid.replaceChildren(...visibleRepositories.map(createRepositoryCard));
    repoGrid.setAttribute("aria-busy", "false");
    repoCount.textContent = query
        ? `${visibleRepositories.length} of ${repositories.length} projects`
        : `${repositories.length} public ${repositories.length === 1 ? "project" : "projects"}`;

    if (visibleRepositories.length === 0) {
        repoMessage.textContent = query ? "No projects match that search. Try another word." : "No public projects found yet.";
        repoMessage.hidden = false;
    } else {
        repoMessage.hidden = true;
    }
}

async function loadRepositories() {
    repoGrid.replaceChildren();
    repoGrid.setAttribute("aria-busy", "true");
    repoMessage.hidden = true;
    retryButton.hidden = true;
    repoCount.textContent = "Loading projects…";

    try {
        const allRepositories = [];
        for (let page = 1; ; page += 1) {
            const response = await fetch(
                `https://api.github.com/users/${username}/repos?type=owner&sort=created&direction=desc&per_page=${pageSize}&page=${page}`,
                { headers: { Accept: "application/vnd.github+json" } }
            );
            if (!response.ok) {
                throw new Error(`GitHub returned ${response.status}`);
            }

            const pageRepositories = await response.json();
            allRepositories.push(...pageRepositories);
            if (pageRepositories.length < pageSize) break;
        }

        repositories = allRepositories.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        renderRepositories();
    } catch (error) {
        console.error("Unable to load GitHub repositories:", error);
        repoGrid.setAttribute("aria-busy", "false");
        repoCount.textContent = "Projects couldn’t be loaded";
        repoMessage.textContent = "GitHub’s public API is temporarily unavailable. Please try again in a moment.";
        repoMessage.hidden = false;
        retryButton.hidden = false;
    }
}

repoSearch.addEventListener("input", renderRepositories);
retryButton.addEventListener("click", loadRepositories);

document.addEventListener("keydown", (event) => {
    if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
        event.preventDefault();
        repoSearch.focus();
    }
});

const sectionObserver = new IntersectionObserver((entries) => {
    const activeEntry = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!activeEntry) return;

    document.querySelectorAll(".side-link").forEach((link) => {
        const isCurrent = link.hash === `#${activeEntry.target.id}`;
        link.classList.toggle("active", isCurrent);
        if (isCurrent) {
            link.setAttribute("aria-current", "location");
        } else {
            link.removeAttribute("aria-current");
        }
    });
}, { rootMargin: "-40% 0px -50% 0px", threshold: 0 });

document.querySelectorAll(".section-wrap[id]").forEach((section) => sectionObserver.observe(section));

loadRepositories();
