// Motion and layout extras. Pairs with css/theme.css.
(function () {
    var phone = window.matchMedia("(max-width: 767px)");
    var started = false;
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function all(selector, root) {
        return [].slice.call((root || document).querySelectorAll(selector));
    }

    function make(tag, className, parent) {
        var el = document.createElement(tag);
        el.className = className;
        if (parent) {
            parent.appendChild(el);
        }
        return el;
    }

    // Wrap each word of the text nodes under `node` in a span.
    function splitWords(node, className, found) {
        [].slice.call(node.childNodes).forEach(function (child) {
            if (child.nodeType === 1) {
                splitWords(child, className, found);
                return;
            }
            if (child.nodeType !== 3) {
                return;
            }
            var frag = document.createDocumentFragment();
            child.textContent.split(/(\s+)/).forEach(function (part) {
                if (!part.trim()) {
                    frag.appendChild(document.createTextNode(part));
                    return;
                }
                var span = make("span", className);
                span.textContent = part;
                span.style.setProperty("--i", found.length);
                found.push(span);
                frag.appendChild(span);
            });
            node.replaceChild(frag, child);
        });
        return found;
    }

    function menu() {
        var button = document.querySelector(".navbar-toggle");
        if (!button) {
            return;
        }
        button.removeAttribute("data-toggle");
        button.setAttribute("aria-expanded", "false");

        function set(open) {
            document.body.classList.toggle("m-menu-open", open);
            button.setAttribute("aria-expanded", String(open));
        }

        button.addEventListener("click", function () {
            set(!document.body.classList.contains("m-menu-open"));
        });
        all(".navbar-nav > li:not(.hidden)").forEach(function (item, index) {
            item.style.setProperty("--i", index);
            item.addEventListener("click", function () {
                set(false);
            });
        });
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") {
                set(false);
            }
        });
        phone.addListener(function () {
            set(false);
        });
    }

    // Last word of each section title goes italic serif.
    function headings() {
        all(".section-heading").forEach(function (heading) {
            var words = heading.textContent.trim().split(/\s+/);
            var em = document.createElement("em");
            em.textContent = words.pop();
            heading.textContent = words.length ? words.join(" ") + " " : "";
            heading.appendChild(em);
        });
    }

    function awards() {
        var grid = document.querySelector(".news-grid");
        if (!grid) {
            return;
        }
        var cards = all(".news-card", grid);
        var tabs = make("div", "m-only m-tabs");
        var controls = make("div", "m-only m-controls");
        var bar = make("span", "", make("div", "m-progress", controls));

        function isMedia(card) {
            return !!card.querySelector(".tag-media");
        }

        function update() {
            var shown = grid.clientWidth / (grid.scrollWidth || 1);
            var travel = grid.scrollWidth - grid.clientWidth;
            var at = travel > 0 ? grid.scrollLeft / travel : 1;
            bar.parentNode.style.setProperty("--p", shown + (1 - shown) * at);
        }

        ["All", "Awards", "Media"].forEach(function (name) {
            var tab = make("button", "", tabs);
            tab.type = "button";
            tab.textContent = name;
            tab.setAttribute("aria-pressed", String(name === "All"));
            tab.addEventListener("click", function () {
                all("button", tabs).forEach(function (other) {
                    other.setAttribute("aria-pressed", String(other === tab));
                });
                cards.forEach(function (card) {
                    var hide = name !== "All" && isMedia(card) !== (name === "Media");
                    card.classList.toggle("m-hidden", hide);
                });
                grid.scrollLeft = 0;
                update();
            });
        });

        [-1, 1].forEach(function (direction) {
            var arrow = make("button", "", controls);
            arrow.type = "button";
            arrow.textContent = direction < 0 ? "\u2190" : "\u2192";
            arrow.setAttribute("aria-label", direction < 0 ? "Previous" : "Next");
            arrow.addEventListener("click", function () {
                grid.scrollBy({ left: direction * grid.clientWidth * 0.8, behavior: "smooth" });
            });
        });

        grid.parentNode.insertBefore(tabs, grid);
        grid.parentNode.appendChild(controls);
        grid.addEventListener("scroll", update, { passive: true });
        update();
    }

    function projects() {
        var section = document.getElementById("projects");
        if (!section) {
            return;
        }
        var items = all(".portfolio-item", section);
        var marquee = make("div", "m-only m-marquee");
        var half = Math.ceil(items.length / 2);

        [items.slice(0, half), items.slice(half)].forEach(function (group) {
            var row = make("div", "m-marquee-row", marquee);
            // Two identical passes so the loop has no seam.
            [false, true].forEach(function (isCopy) {
                group.forEach(function (item) {
                    var link = item.querySelector(".portfolio-link");
                    var tile = link.cloneNode(false);
                    tile.className = "m-tile";
                    tile.removeAttribute("style");
                    var img = make("img", "", tile);
                    img.src = link.querySelector("img").getAttribute("src");
                    img.alt = "";
                    make("span", "", tile).textContent = item.querySelector("h4").textContent;
                    if (isCopy) {
                        tile.tabIndex = -1;
                        tile.setAttribute("aria-hidden", "true");
                    }
                    row.appendChild(tile);
                });
            });
        });

        // Hold to stop the drift while choosing a tile.
        marquee.addEventListener("touchstart", function () {
            marquee.classList.add("m-paused");
        }, { passive: true });
        ["touchend", "touchcancel"].forEach(function (name) {
            marquee.addEventListener(name, function () {
                marquee.classList.remove("m-paused");
            });
        });

        section.appendChild(marquee);
        section.classList.add("m-has-marquee");
    }

    function reveals() {
        if (calm || !("IntersectionObserver" in window)) {
            return;
        }
        var targets = all(".section-heading, .section-subheading, .hero-photo-col, .hero-section h1, " +
            ".exp-row, .teaching-thumb-link, .teaching-list, .outside-card, .poster-card, " +
            ".m-marquee, .contact-details, .m-wordmark");
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("m-in");
                    observer.unobserve(entry.target);
                }
            });
        }, { rootMargin: "0px 0px -8% 0px" });
        targets.forEach(function (el) {
            el.classList.add("m-reveal");
            observer.observe(el);
        });
    }

    // Scroll-linked effects: the bio lights up word by word, research cards recede.
    function scrolling() {
        var lede = document.querySelector(".hero-lede");
        var words = lede && !calm ? splitWords(lede, "m-lit", []) : [];
        var cards = all(".research-card-col");
        var queued = false;

        cards.forEach(function (card, index) {
            card.style.setProperty("--n", index % 7);
        });

        function frame() {
            queued = false;
            if (!phone.matches) {
                return;
            }
            var height = window.innerHeight;

            if (words.length) {
                var box = lede.getBoundingClientRect();
                var done = (height * 0.9 - box.top) / (box.height * 0.8);
                words.forEach(function (word, index) {
                    word.style.setProperty("--lit", index / words.length < done ? 1 : 0.18);
                });
            }

            if (!calm) {
                // DOM order follows the masonry columns, so sort by position.
                var ordered = all(".research-card-col");
                ordered.forEach(function (card, index) {
                    var next = ordered[index + 1];
                    var covered = 0;
                    if (next) {
                        var mine = card.getBoundingClientRect();
                        var gap = next.getBoundingClientRect().top - mine.top;
                        covered = Math.min(1, Math.max(0, 1 - gap / mine.height));
                    }
                    card.firstElementChild.style.setProperty("--s", 1 - covered * 0.06);
                    card.firstElementChild.style.setProperty("--b", 1 - covered * 0.5);
                });
            }
        }

        function request() {
            if (!queued) {
                queued = true;
                window.requestAnimationFrame(frame);
            }
        }

        window.addEventListener("scroll", request, { passive: true });
        window.addEventListener("resize", request);
        frame();
    }

    function start() {
        if (started || !phone.matches) {
            return;
        }
        started = true;

        var statement = document.querySelector(".m-statement");
        if (statement && !calm) {
            splitWords(statement, "m-word", []);
        }
        menu();
        headings();
        awards();
        projects();
        reveals();
        scrolling();
    }

    phone.addListener(start);
    start();
})();
