// main.js

// === 1. FIREBASE IMPORTS AND INITIALIZATION ===
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, serverTimestamp, query, orderBy, limit, doc, getDoc, onSnapshot, where, updateDoc, arrayUnion } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDspVw65zB5aCfeFacVOLKPiqhnOCxy6FE",
  authDomain: "cultural-diaries.firebaseapp.com",
  projectId: "cultural-diaries",
  storageBucket: "cultural-diaries.firebasestorage.app",
  messagingSenderId: "608585692903",
  appId: "1:608585692903:web:4289dcdb8981cfd5e35442",
  measurementId: "G-FPEVBJPSKK"
};

// Initialize Firebase services
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Get a reference to the navigation list
const navList = document.querySelector('nav ul');

// === 2. AUTHENTICATION CHECK AND NAVIGATION UPDATE ===
const checkAuthAndLoadContent = () => {
    onAuthStateChanged(auth, (user) => {
        if (user) {
            if (navList) {
                navList.innerHTML = `
                  <li><a href="Home.html">Home</a></li>
                  <li><a href="traditions.html">Traditions</a></li>
                  <li><a href="travel.html">Travel</a></li>
                  <li><a href="gallery.html">Gallery</a></li>
                  <li><a href="blog.html">Blog</a></li>
                  <li><a href="share.html">Share Story</a></li>
                  <li><a href="#" id="logout-btn">Logout</a></li>
                `;
            }
            if (allBlogPostsContainer) {
                fetchAllBlogs();
            }
        } else {
            if (navList) {
                navList.innerHTML = `
                  <li><a href="Home.html">Home</a></li>
                  <li><a href="traditions.html">Traditions</a></li>
                  <li><a href="travel.html">Travel</a></li>
                  <li><a href="gallery.html">Gallery</a></li>
                  <li><a href="blog.html">Blog</a></li>
                  <li><a href="about.html">About</a></li>
                  <li><a href="login-register.html">Login/Register</a></li>
                `;
            }
            const requiresAuth = ['blog.html', 'share.html'];
            const currentPage = window.location.pathname.split('/').pop();
            if (requiresAuth.includes(currentPage) && !user) {
                if (currentPage === 'blog.html' || currentPage === 'share.html') {
                    window.location.href = 'login-register.html';
                }
            }
        }
    });
}

// === 3. LOGOUT LOGIC ===
document.addEventListener('click', async (e) => {
    if (e.target && e.target.id === 'logout-btn') {
        e.preventDefault();
        try {
            await signOut(auth);
            alert('You have been logged out.');
            window.location.href = 'Home.html';
        } catch (error) {
            console.error('Logout error: ', error);
        }
    }
});

// === 4. LOGIN AND REGISTRATION LOGIC ===
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        try {
            await signInWithEmailAndPassword(auth, email, password);
            window.location.href = 'Home.html';
        } catch (error) {
            alert('Login failed: ' + error.message);
        }
    });
}
if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;
        try {
            await createUserWithEmailAndPassword(auth, email, password);
            alert('Registration successful! You can now log in.');
            window.location.href = 'login-register.html';
        } catch (error) {
            alert('Registration failed: ' + error.message);
        }
    });
}

// === 5. BLOG POST SUBMISSION LOGIC (for share.html) ===
const blogPostForm = document.getElementById('blogPostForm');
if (blogPostForm) {
    blogPostForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const user = auth.currentUser;
        if (!user) {
            alert('You must be logged in to share a story.');
            window.location.href = 'login-register.html';
            return;
        }
        const title = document.getElementById('blogTitle').value;
        const content = document.getElementById('blogContent').value;
        try {
            await addDoc(collection(db, 'allPosts'), {
                title: title,
                description: content,
                authorId: user.uid,
                authorEmail: user.email,
                createdAt: serverTimestamp(),
                postType: 'story',
                comments: []
            });
            alert('Your blog post has been submitted!');
            blogPostForm.reset();
            window.location.href = 'blog.html';
        } catch (error) {
            alert('Error submitting post: ' + error.message);
        }
    });
}

// === 6. BLOG POST DISPLAY LOGIC (for Home.html and blog.html) ===
const latestBlogPostsContainer = document.getElementById('latest-blog-posts');
const allBlogPostsContainer = document.getElementById('blogPostsContainer');

const createPostElement = (post, postId) => {
    const postElement = document.createElement('article');
    postElement.classList.add('blog-post');
    postElement.setAttribute('data-post-id', postId);
    const formattedDate = post.createdAt ? new Date(post.createdAt.toDate()).toLocaleDateString() : 'Just now';
    const postType = post.postType ? post.postType.charAt(0).toUpperCase() + post.postType.slice(1) : 'General';
    postElement.innerHTML = `
      <h3>${post.title}</h3>
      <p class="post-type"><strong>Category:</strong> ${postType}</p>
      <p class="author">By: ${post.authorEmail || 'Anonymous'} on ${formattedDate}</p>
      <p>${post.description ? post.description.substring(0, 200) : ''}...</p>
      <a href="#" class="read-more">Read More</a>
    `;
    const readMoreLink = postElement.querySelector('.read-more');
    readMoreLink.addEventListener('click', (e) => {
        e.preventDefault();
        displayFullPost(postId);
    });
    return postElement;
};

const createCommentElement = (comment) => {
    const commentP = document.createElement('p');
    commentP.innerHTML = `<strong>${comment.author}:</strong> ${comment.text}`;
    return commentP;
};

const displayFullPost = (postId) => {
    if (allBlogPostsContainer) {
        const postRef = doc(db, 'allPosts', postId);
        onSnapshot(postRef, (docSnap) => {
            if (docSnap.exists()) {
                const post = docSnap.data();
                allBlogPostsContainer.innerHTML = '';
                const fullPostElement = document.createElement('article');
                fullPostElement.classList.add('full-blog-post');
                const formattedDate = post.createdAt ? new Date(post.createdAt.toDate()).toLocaleDateString() : 'Just now';
                const postType = post.postType ? post.postType.charAt(0).toUpperCase() + post.postType.slice(1) : 'General';
                fullPostElement.innerHTML = `
                  <h3>${post.title}</h3>
                  <p class="post-type"><strong>Category:</strong> ${postType}</p>
                  <p class="author">By: ${post.authorEmail || 'Anonymous'} on ${formattedDate}</p>
                  <p>${post.description}</p>
                  <div class="comments-section">
                    <h4>Comments</h4>
                    <div id="comments-${postId}"></div>
                    <form class="comment-form" data-post-id="${postId}">
                      <label for="comment-author-${postId}">Name:</label>
                      <input type="text" id="comment-author-${postId}" required>
                      <label for="comment-text-${postId}">Your Comment:</label>
                      <textarea id="comment-text-${postId}" rows="2" required></textarea>
                      <button type="submit" class="btn">Post Comment</button>
                    </form>
                  </div>
                `;
                allBlogPostsContainer.appendChild(fullPostElement);
                if (post.comments) {
                    const commentsDiv = document.getElementById(`comments-${postId}`);
                    post.comments.forEach(comment => {
                        commentsDiv.appendChild(createCommentElement(comment));
                    });
                }
                attachCommentFormListeners();
            } else {
                allBlogPostsContainer.innerHTML = '<p>Blog post not found.</p>';
            }
        });
    }
};

// Function to handle comment submissions
function attachCommentFormListeners() {
    const commentForms = document.querySelectorAll(".comment-form");
    commentForms.forEach(form => {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const postId = form.dataset.postId;
            const authorInput = document.getElementById(`comment-author-${postId}`);
            const textInput = document.getElementById(`comment-text-${postId}`);
            const newComment = {
                author: authorInput.value,
                text: textInput.value,
                timestamp: new Date()
            };
            try {
                const docRef = doc(db, "allPosts", postId);
                await updateDoc(docRef, { comments: arrayUnion(newComment) });
                authorInput.value = "";
                textInput.value = "";
            } catch (error) {
                console.error("Error adding comment: ", error);
                alert("Error submitting comment. Please try again.");
            }
        });
    });
}

if (latestBlogPostsContainer) {
    const fetchLatestBlogs = async () => {
        const blogsRef = collection(db, 'allPosts');
        const q = query(blogsRef, orderBy('createdAt', 'desc'), limit(3));
        onSnapshot(q, (querySnapshot) => {
            latestBlogPostsContainer.innerHTML = '';
            if (querySnapshot.empty) {
                latestBlogPostsContainer.innerHTML = '<p>No blog posts found.</p>';
            } else {
                const postsList = document.createElement('ul');
                querySnapshot.forEach((doc) => {
                    const post = doc.data();
                    const listItem = document.createElement('li');
                    listItem.innerHTML = `<a href="blog.html?postId=${doc.id}">${post.title}</a>`;
                    postsList.appendChild(listItem);
                });
                latestBlogPostsContainer.appendChild(postsList);
            }
        });
    };
    fetchLatestBlogs();
}

if (allBlogPostsContainer) {
    const fetchAllBlogs = async () => {
        const params = new URLSearchParams(window.location.search);
        const postId = params.get('postId');
        if (postId) {
            displayFullPost(postId);
        } else {
            const blogsRef = collection(db, 'allPosts');
            const q = query(blogsRef, orderBy('createdAt', 'desc'));
            onSnapshot(q, (querySnapshot) => {
                allBlogPostsContainer.innerHTML = '';
                if (querySnapshot.empty) {
                    allBlogPostsContainer.innerHTML = '<p>No blog posts found.</p>';
                } else {
                    querySnapshot.forEach((doc) => {
                        const post = doc.data();
                        const postId = doc.id;
                        const postElement = createPostElement(post, postId);
                        allBlogPostsContainer.appendChild(postElement);
                    });
                }
            });
        }
    };
    fetchAllBlogs();
}

// === 7. INITIALIZATION CALL ===
checkAuthAndLoadContent();