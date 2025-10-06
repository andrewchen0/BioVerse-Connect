// GLOBAL VARIABLES AND DATA STRUCTURES ______________________________________________________

// main data
let fullPostDataset = [];
let dashboardScrollPosition = 0;
let currentUsername = '';
let currentViewingPostIndex = null;
let currentViewingPostTitle = null;

// page data
let currentDisplayData = [];
let previousDisplayData = [];
let currPostIndex = 0;
const postsPerPage = 15;

// user data
let userAccounts = {};
let userPostInteractions = {};
let userComments = {};
let userPostInteractionsByTitle = {};
let userCommentsByTitle = {};


// AUTHENTICATION FUNCTIONS (LOGIN/SIGNUP) ___________________________________________________

// show signup page
function showSignup() {
    // show signup
    const loginPage = document.getElementById('login-page');
    const signupPage = document.getElementById('signup-page');
    loginPage.classList.add('hidden');
    signupPage.classList.remove('hidden');
}

// submit login form
function submitLogin(event) {
    event.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    // check login
    if (username && password && userAccounts[username] && userAccounts[username] === password) {
        currentUsername = username;
        dashboardScrollPosition = 0;
        
        // ensure user interaction data exists
        if (!userPostInteractions[username]) {
            userPostInteractions[username] = {};
        }
        if (!userComments[username]) {
            userComments[username] = {};
        }
        if (!userPostInteractionsByTitle[username]) {
            userPostInteractionsByTitle[username] = {};
        }
        if (!userCommentsByTitle[username]) {
            userCommentsByTitle[username] = {};
        }
        
        // switch to dashboard page and load posts
        const loginPage = document.getElementById('login-page');
        const dashboardPage = document.getElementById('dashboard-page');
        loginPage.classList.add('hidden');
        dashboardPage.classList.remove('hidden');
        // set scroll position to 0 before browser can set it to previous position
        document.documentElement.scrollTop = 0;
        generatePosts();
    } else {
        // warn user
        alert('Invalid username or password. Please try again or sign up for a new account.');
    }
}

// submit signup form
function submitSignup(event) {
    event.preventDefault();
    const username = document.getElementById('signup-username').value;
    const password = document.getElementById('signup-password').value;

    if (username && password) {
    // check if username exists
        if (userAccounts[username]) {
            alert('Username already exists. Please choose a different username.');
            return;
        }
        const existingUsernames = Object.keys(userAccounts);
        for (let existingUsername of existingUsernames) {
            if (userAccounts[existingUsername] === password) {
                alert('Password already in use. Please choose a different password.');
                return;
            }
        }
        
        // create new acount
        userAccounts[username] = password;
        userPostInteractions[username] = {};
        userComments[username] = {};
        userPostInteractionsByTitle[username] = {};
        userCommentsByTitle[username] = {};
        
        alert('Account created successfully! Please log in.');
        
        // switch back to login page and reset signup form
        const loginPage = document.getElementById('login-page');
        const signupPage = document.getElementById('signup-page');
        signupPage.classList.add('hidden');
        loginPage.classList.remove('hidden');
        const signupForm = document.querySelector('.signup-form');
        signupForm.reset();
    }
}


// DASHBOARD FUNCTIONS (POST DISPLAY, PAGINATION, SEARCH) ____________________________________

// create new data for a post using title as key
function createPostData(username, postTitle) {
    // make user data for post
    if (!userPostInteractionsByTitle[username]) userPostInteractionsByTitle[username] = {};
    if (!userCommentsByTitle[username]) userCommentsByTitle[username] = {};
    if (!userPostInteractionsByTitle[username][postTitle]) userPostInteractionsByTitle[username][postTitle] = { liked: false };
    if (!userCommentsByTitle[username][postTitle]) userCommentsByTitle[username][postTitle] = [];
}

// generate posts on dashboard
async function generatePosts() {
    // show posts
    if (!postData || postData.length === 0) {
        document.getElementById('posts-container').innerHTML = '<p>No posts available.</p>';
        return;
    }
    fullPostDataset = postData;
    previousDisplayData = [];
    currentDisplayData = postData;
    currPostIndex = 0;
    displayPosts(postData, true);
}

// display posts on dashboard
function displayPosts(dataToDisplay, clearContainer = true) {
    const postsContainer = document.getElementById('posts-container');
    const template = document.getElementById('dashboard-post-template');
    
    // show 15 posts at a time
    if (clearContainer) {
        postsContainer.innerHTML = '';
        currPostIndex = 0;
    }
    
    currentDisplayData = dataToDisplay;
    const endIndex = Math.min(currPostIndex + postsPerPage, dataToDisplay.length);
    const postsToShow = dataToDisplay.slice(currPostIndex, endIndex);

    postsToShow.forEach((post, localIndex) => {
        const globalIndex = currPostIndex + localIndex;
        const instance = template.content.cloneNode(true);
        const postContainer = instance.querySelector('.post-container');
        postContainer.setAttribute('data-post-index', globalIndex);
        
        // create post data using title as key
        const postTitle = post.Title || 'No Title';
        createPostData(currentUsername, postTitle);
        
        // get data about likes and comments using title
        const globalLikes = countGlobalLikesByTitle(postTitle);
        const totalComments = countGlobalCommentsByTitle(postTitle);
        const userLiked = userPostInteractionsByTitle[currentUsername][postTitle].liked;
        
        // set up like button and comment count
        const likeButton = instance.querySelector('.like-button');
        likeButton.setAttribute('data-post-title', postTitle);
        likeButton.innerHTML = `${userLiked ? '♥' : '♡'} <span class="like-count">${globalLikes}</span>`;
        if (userLiked) likeButton.classList.add('liked');
        
        instance.querySelector('.comment-count').textContent = `💬 ${totalComments} comments`;
        
        // set contents of post (title, authors, abstract)
        instance.querySelector('#post-title-text').textContent = post.Title || 'No Title';

        // set authors (format handled in separate function)
        instance.querySelector('#post-researchers').textContent = formatAuthors(post.Authors);
        
        let abstract = post.Abstract || 'No Abstract Available';
        if (abstract.length > 700) abstract = abstract.substring(0, 700) + '...';
        instance.querySelector('#post-text').innerHTML = abstract;
        
        postsContainer.appendChild(instance);
    });
    
    currPostIndex = endIndex;
}

// helper functions to count likes and comments by title
function countGlobalLikesByTitle(postTitle) {
    // count likes
    return Object.values(userPostInteractionsByTitle)
        .filter(user => user[postTitle] && user[postTitle].liked).length;
}

function countGlobalCommentsByTitle(postTitle) {
    // count comments
    return Object.values(userCommentsByTitle)
        .reduce((total, user) => total + (user[postTitle] ? user[postTitle].length : 0), 0);
}

// helper function to format authors list in posts
function formatAuthors(authors) {
    // format authors
    if (!authors || authors === 'Authors: N/A') return 'Authors: N/A';
    let cleanAuthors = authors.replaceAll('[', '').replaceAll(']', '').replaceAll('"', '').replaceAll("'", '');
    const authorArray = cleanAuthors.split(', ');
    const groupedAuthors = [];
    for (let i = 0; i < authorArray.length; i += 2) groupedAuthors.push(authorArray.slice(i, i + 2).join(', '));
    const formattedAuthors = groupedAuthors.join('; ');
    if (authorArray.length > 6) return `Authors: ${formattedAuthors.split('; ').slice(0, 3).join('; ')} et al.`;
    return `Authors: ${formattedAuthors}`;
}


// FULL POST VIEW FUNCTIONS __________________________________________________________________

// show full post page
function showFullPost(event) {
    // show full post
    dashboardScrollPosition = window.scrollY;
    
    const dashboardPage = document.getElementById('dashboard-page');
    const fullPostPage = document.getElementById('full-post-page');

    // find post container and get index
    const clickedLink = event.target;
    const postContainer = clickedLink.closest('.post-container');
    const displayIndex = parseInt(postContainer.getAttribute('data-post-index'));

    // get data from current display data
    const postData = currentDisplayData[displayIndex];
    
    if (!postData) return;
    
    // store the current post title for comments
    currentViewingPostTitle = postData.Title || 'No Title';

    // extract full information
    const title = postData.Title || 'No Title';
    let authors = postData.Authors || 'Authors: N/A';
    const abstract = postData.Abstract || 'No Abstract Available';
    const link = postData.URL || 'No Link Available';
    
    // format full authors list (different from dashboard posts view)
    if (authors && authors !== 'Authors: N/A') {
        authors = authors.replaceAll('[', '').replaceAll(']', '').replaceAll('\'', '').replaceAll('\"', '');
        const authorArray = authors.split(', ');
        const groupedAuthors = [];
        for (let j = 0; j < authorArray.length; j += 2) {
            const group = authorArray.slice(j, j + 2).join(', ');
            groupedAuthors.push(group);
        }
        authors = `Authors: ${groupedAuthors.join('; ')}`;
    }    
    dashboardPage.classList.add('hidden');
    fullPostPage.classList.remove('hidden');
    
    // set post information
    document.getElementById('full-post-title-text').textContent = title;
    document.getElementById('full-post-authors-text').textContent = authors;
    document.getElementById('full-paper-button-body').textContent = link;
    document.getElementById('full-post-abstract-text').innerHTML = abstract;
    
    // load existing comments for current post
    loadCommentsForPost(currentViewingPostTitle);
}

// function to load existing comments for a given post
function loadCommentsForPost(postTitle) {
    const commentsContainer = document.getElementById('comments-container');

    // clear old comments
    commentsContainer.innerHTML = '';
    
    // get comments for this post from all users
    let allComments = [];
    const allUsernames = Object.keys(userCommentsByTitle);    
    for (let i = 0; i < allUsernames.length; i++) {
        const username = allUsernames[i];

        if (userCommentsByTitle[username]) {
            // check if current user has comments for this post
            if (userCommentsByTitle[username][postTitle]) {
                const userCommentsForThisPost = userCommentsByTitle[username][postTitle];
                
                // add all comments from this user for this post
                for (let j = 0; j < userCommentsForThisPost.length; j++) {
                    const comment = userCommentsForThisPost[j];
                    if (comment && comment.author && comment.text) {
                        allComments.push(comment);
                    }
                }
            }
        }
    }

    // sort the comments by time (oldest first)
    allComments.sort(function(commentA, commentB) {
        const timeA = commentA.timestamp || 0;
        const timeB = commentB.timestamp || 0;
        return timeA - timeB;
    });
    
    // display comments
    for (let k = 0; k < allComments.length; k++) {
        const comment = allComments[k];
        
        const commentTemplate = document.getElementById('comment-template-body');
        const commentInstance = commentTemplate.content.cloneNode(true);
        
        commentInstance.querySelector('#comment-author').textContent = comment.author + ': ';
        commentInstance.querySelector('#comment-text').textContent = comment.text;
        
        commentsContainer.appendChild(commentInstance);
    }
}

// event handling for clicks
document.addEventListener('click', function(event) {
    // handle clicking read full post link
    if (event.target.classList.contains('read-full-post') || event.target.closest('.read-full-post')) {
        event.preventDefault();
        showFullPost(event);
    }

    // handle clicking back to dashboard button
    if (event.target.id === 'back-to-dashboard-link') {
        event.preventDefault();
        exitFullPost();
    }

    // handle clicking like button
    if (event.target.classList.contains('like-button') || event.target.closest('.like-button')) {
        event.preventDefault();
        handleLikeClick(event);
    }

    // handle clicking logout button
    if (event.target.id === 'logout-button') {
        event.preventDefault();
        logout();
    }
});

// exit full post page
function exitFullPost() {
    // back to dashboard
    document.getElementById('full-post-page').classList.add('hidden');
    document.getElementById('dashboard-page').classList.remove('hidden');
    setTimeout(() => window.scrollTo(0, dashboardScrollPosition), 50);
}


// handles logout logic
function logout() {
    // logout
    currentUsername = '';
    dashboardScrollPosition = 0;
    fullPostDataset = [];
    currentViewingPostIndex = null;
    
    // clear input fields and posts
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
    document.getElementById('posts-container').innerHTML = '';
    document.getElementById('comments-container').innerHTML = '';
    
    // go back to login, make everything else hidden
    document.getElementById('dashboard-page').classList.add('hidden');
    document.getElementById('full-post-page').classList.add('hidden');
    document.getElementById('signup-page').classList.add('hidden');
    document.getElementById('login-page').classList.remove('hidden');
}


// LIKE/COMMENT SYSTEM FUNCTIONS _____________________________________________________________

// handle like button clicks
function handleLikeClick(event) {
    const likeButton = event.target.closest('.like-button');
    const postTitle = likeButton.getAttribute('data-post-title');
    
    // like/unlike
    const userInteraction = userPostInteractionsByTitle[currentUsername][postTitle];
    userInteraction.liked = !userInteraction.liked;
    const globalLikes = countGlobalLikesByTitle(postTitle);
    const likeCount = likeButton.querySelector('.like-count');
    likeCount.textContent = globalLikes;
    likeButton.innerHTML = `${userInteraction.liked ? '♥' : '♡'} <span class="like-count">${globalLikes}</span>`;
    likeButton.classList.toggle('liked', userInteraction.liked);
}

// submit comment logic
function submitComment() {
    const commentInput = document.getElementById('comment-input');
    const commentText = commentInput.value.trim();
    if (!commentText || !currentViewingPostTitle) return;
    
    // add comment
    const commentTemplate = document.getElementById('comment-template-body');
    const commentInstance = commentTemplate.content.cloneNode(true);
    commentInstance.querySelector('#comment-author').textContent = currentUsername + ': ';
    commentInstance.querySelector('#comment-text').textContent = commentText;
    document.getElementById('comments-container').appendChild(commentInstance);
    commentInput.value = '';
    // save comment
    const comment = {
        author: currentUsername,
        text: commentText,
        timestamp: Date.now()
    };
    if (!userCommentsByTitle[currentUsername]) userCommentsByTitle[currentUsername] = {};
    if (!userCommentsByTitle[currentUsername][currentViewingPostTitle]) userCommentsByTitle[currentUsername][currentViewingPostTitle] = [];
    userCommentsByTitle[currentUsername][currentViewingPostTitle].push(comment);
    // update comment count
    updatePostCommentCount(currentViewingPostTitle);
}

// helper function to update comment count
function updatePostCommentCount(postTitle) {
    const globalComments = countGlobalCommentsByTitle(postTitle);
    
    // update comment count
    const posts = document.querySelectorAll('.post-container');
    posts.forEach(post => {
        const titleElement = post.querySelector('#post-title-text');
        if (titleElement && titleElement.textContent === postTitle) {
            const commentCountSpan = post.querySelector('.comment-count');
            if (commentCountSpan) {
                commentCountSpan.textContent = `💬 ${globalComments} comments`;
            }
        }
    });
}

// event listeners
const signupLink = document.getElementById('signup-link');
signupLink.addEventListener('click', showSignup);

const loginForm = document.querySelector('.login-form');
loginForm.addEventListener('submit', submitLogin);

const signupForm = document.querySelector('.signup-form');
signupForm.addEventListener('submit', submitSignup);

// comment form event listeners
const commentForm = document.getElementById('comment-form');
commentForm.addEventListener('submit', function(event) {
    event.preventDefault();
    submitComment();
});

document.getElementById('comment-input').addEventListener('keydown', function(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        submitComment();
    }
});

// load more posts
const loadMoreLink = document.getElementById('load-more-posts-link');
loadMoreLink.addEventListener('click', function(event) {
    event.preventDefault();
    if (currentDisplayData && currPostIndex < currentDisplayData.length) {
        displayPosts(currentDisplayData, false);
    }
});

// simple search logic
document.getElementById('search-bar-input').addEventListener('input', function(event) {
    const query = event.target.value.toLowerCase().trim();
    
    if (query === '') {
        // show all posts if search is empty
        displayPosts(fullPostDataset, true);
    } else {
        // filter posts based on title and abstract
        const filteredPosts = fullPostDataset.filter(post => {
            const title = (post.Title || '').toLowerCase();
            const abstract = (post.Abstract || '').toLowerCase();
            return title.includes(query) || abstract.includes(query);
        });
        displayPosts(filteredPosts, true);
    }
});