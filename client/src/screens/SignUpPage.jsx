import React from "react";
import "./SignUpPage.css";
import { useNavigate, Link } from "react-router-dom";

const SignupPage = () => {
  const navigate = useNavigate();

  const signup = async (e) => {
    e.preventDefault();

    const username = document.getElementById("signupUsername").value;
    const password = document.getElementById("signupPassword").value;

    if (!username || !password) {
      alert("Please fill in all fields.");
      return;
    }

    try {
      const response = await fetch("/save-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (response.ok) {
        alert("Signup successful! Please login.");
        navigate("/login");
      } else {
        const errorText = await response.text();
        alert(errorText);
      }
    } catch (error) {
      console.error("Signup error:", error);
      alert("Something went wrong during signup.");
    }
  };

  return (
    <div className="Signup-body">
      <div className="container">
        <div className="sideimg">
          <img src="https://static.vecteezy.com/system/resources/previews/018/998/164/non_2x/video-call-conference-working-from-home-social-distancing-business-discussion-free-vector.jpg" alt="Sign Up Illustration" />
        </div>
        <div className="form-container">
          <h2>SIGN UP</h2>
          <form className="signup-form" onSubmit={signup}>
            <input type="text" id="signupUsername" placeholder="Username" />
            <input type="text" id="email" placeholder="Email" required />
            <input type="password" id="signupPassword" placeholder="Password" />
            <button type="submit" className="submitbtn">Sign Up</button>
          </form>
          <div className="signup-link">
            <p>
              Already have an account? <Link to="/login">Login</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignupPage;