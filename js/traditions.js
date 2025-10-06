// traditions.js

// Firebase imports
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import { getFirestore, collection, addDoc, onSnapshot, query, orderBy, doc, updateDoc, arrayUnion, where, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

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

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Reference the single, master collection
const allPostsCollection = collection(db, "allPosts");

// === Post Submission Logic ===
const postForm = document.getElementById("tradition-post-form");
if (postForm) {
  postForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const postTitle = postForm.postTitle.value;
    const postDescription = postForm.postDescription.value;
    try {
      await addDoc(allPostsCollection, {
        title: postTitle,
        description: postDescription,
        createdAt: serverTimestamp(),
        comments: [],
        postType: 'tradition'
      });
      postForm.reset();
      alert("Post submitted successfully!");
    } catch (error) {
      console.error("Error adding document: ", error);
      alert("Error submitting post. Please try again.");
    }
  });
}

// === Display Posts Logic ===
const traditionsContainer = document.getElementById("traditions-container");
if (traditionsContainer) {
  const postsQuery = query(allPostsCollection, where("postType", "==", "tradition"), orderBy("createdAt", "desc"));
  onSnapshot(postsQuery, (snapshot) => {
    traditionsContainer.innerHTML = '<h2>Traditions Around the World</h2>';
    if (snapshot.empty) {
      traditionsContainer.innerHTML += '<p>No tradition posts found. Be the first to share!</p>';
    } else {
      snapshot.forEach((doc) => {
        const post = doc.data();
        const postId = doc.id;
        const postArticle = document.createElement('article');
        postArticle.innerHTML = `
         <h3>${post.title}</h3>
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
        traditionsContainer.appendChild(postArticle);
        if (post.comments) {
          const commentsDiv = document.getElementById(`comments-${postId}`);
          post.comments.forEach(comment => {
            const commentP = document.createElement('p');
            commentP.innerHTML = `<strong>${comment.author}:</strong> ${comment.text}`;
            commentsDiv.appendChild(commentP);
          });
        }
      });
      attachCommentFormListeners();
    }
  });
}

// === Comment Submission Logic ===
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