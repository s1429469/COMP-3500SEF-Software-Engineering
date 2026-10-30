/* Legacy role-specific bookmarks now share the same login page. */
location.replace(new URL('../../login.html', document.currentScript.src).href);
