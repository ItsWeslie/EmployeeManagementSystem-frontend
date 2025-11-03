
    window.addEventListener('DOMContentLoaded', () => {
      showSection('profileSection');
      feather.replace();
      fetchProfileData();
    });
  
    const token = localStorage.getItem("Token");

    function isTokenExpired(token) {
        try {
          const payloadBase64 = token.split('.')[1];
          const decodedJson = atob(payloadBase64);
          const decoded = JSON.parse(decodedJson);

          if (!decoded.exp) return false;

          const now = Math.floor(Date.now() / 1000);
          return decoded.exp < now;
        } catch (e) {
          console.error("Invalid token format", e);
          return true; 
        }
    }

    if (isTokenExpired(token)) {
    logout();
    }

    function fetchUsereData(id)
    {

      try{
      
      if(!token)
      {
        window.location.href="login.html";
      }

      switch(id)
      {
        case "attendanceSection":
          fetchAttendanceData();
          break;
        case "salarySection":
          fetchSalaryData();
          break;
        case "leaveSection":
          fetchLeaveHistoryData();
          break;
        case "passwordSection":
          handlePasswordChange();
          break;
        case "newsSection":
          fetchNews();
          break;
      }
    }
    catch(e)
    {
      console.log("error occured while fetching data!");
    }
    }

    const sections = ['profileSection', 'attendanceSection', 'salarySection', 'leaveSection', 'passwordSection', "newsSection"];
    
    function showSection(id) {
      sections.forEach(sec => {
        document.getElementById(sec).classList.add('hidden');
      });
      fetchUsereData(id);
      document.getElementById(id).classList.remove('hidden');
        
      setTimeout(() => {
        if (calendar) calendar.render();
      }, 50);//used for attendance calendar
    }


    //profile section

    let userData = {};

    async function fetchProfileData()
    {
      const email = localStorage.getItem("Email");
    
      try{

        const response = await fetch(`http://localhost:8080/employee/getMyData/${email}`,
        {
          method: "GET",
          headers: { 
            "Content-Type":"application/json",
            "Authorization": `Bearer ${token}`
          },
        });

        if(!response.ok)
        {
          showToast("Failed to fetch user data!","red");
          return;
        }

      let data = await response.json();
      Object.assign(userData,data);
      populateUserData();
      
      }
      catch(e)
      {
        console.log(e.message);
      }
    }

    function populateUserData()
    {
      const welcomeMsg = document.getElementById("welcomeMsg");
      welcomeMsg.innerHTML=`<p>Welcome, ${userData.name}</p>`;

      document.getElementById("profileImage").src = `data:${userData.imageType};base64,${userData.imageData}` || '/images/user.png';  
      document.getElementById("employeeName").textContent = userData.name || 'N/A';
      document.getElementById("employeeRole").textContent = userData.role || 'N/A';

      const profileInfo = document.getElementById("profileInfo");
      profileInfo.innerHTML = `
        <p><strong>Employee ID:</strong> ${userData.empId || 'N/A'}</p>
        <p><strong>Username:</strong> ${userData.userName || 'N/A'}</p>
        <p><strong>Address:</strong> ${userData.address || 'N/A'}</p>
        <p><strong>City:</strong> ${userData.city || 'N/A'}</p>
        <p><strong>State:</strong> ${userData.state || 'N/A'}</p>
        <p><strong>Nationality:</strong> ${userData.nationality || 'N/A'}</p>
        <p><strong>Blood Group:</strong> ${userData.bloodGroup || 'N/A'}</p>
        <p><strong>Phone Number:</strong> ${userData.phone || 'N/A'}</p>
        <p><strong>Date of Birth:</strong> ${userData.dob || 'N/A'}</p>
        <p><strong>Department:</strong> ${userData.department || 'N/A'}</p>
        <p><strong>Email:</strong> ${userData.email || 'N/A'}</p>
        <p><strong>Join Date:</strong> ${userData.joinDate || 'N/A'}</p>
        <p><strong>Work Location:</strong> ${userData.workLocation || 'N/A'}</p>
        <p><strong>Gender:</strong> ${userData.gender || 'N/A'}</p>
        <p><strong>Father's Name:</strong> ${userData.fatherName || 'N/A'}</p>
        <p><strong>Marital Status:</strong> ${userData.maritalStatus || 'N/A'}</p>
        <p><strong>Spouse Name:</strong> ${userData.spouseName || 'N/A'}</p>
      `;
    }

    document.getElementById('profileForm')?.addEventListener('submit', e => {
      e.preventDefault();
      showToast('Profile updated successfully!', 'green');
    });

    function showToast(message, color) {
      const toast = document.getElementById('toast');
      toast.textContent = message;
      toast.className = `fixed bottom-4 right-4 bg-${color}-600 text-white px-4 py-2 rounded shadow-lg z-50`;
      toast.classList.remove('hidden');
      setTimeout(() => toast.classList.add('hidden'), 3000);
    }

    function convertToDateInputFormat(dateStr) {
    if (!dateStr) return '';
    const [day, month, year] = dateStr.split('-');
    return `${year}-${month}-${day}`; // returns YYYY-MM-DD
    }

    function convertToDateToDDMMYYYY(dateStr) {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    return `${day}-${month}-${year}`; // returns DD-MM-YYYY
    }

    function formatTime(date) {
      let hours = String(date.getHours()).padStart(2, "0");
      let minutes = String(date.getMinutes()).padStart(2, "0");
      let seconds = String(date.getSeconds()).padStart(2, "0");
      return `${hours}:${minutes}:${seconds}`;
    }

    function toggleEdit() {
      const info = document.getElementById('profileInfo');
      const form = document.getElementById('editForm');
      const btn = document.getElementById('editToggleBtn');
      const isEditing = !form.classList.contains('hidden');
      
      if (isEditing) {
        form.classList.add('hidden');
        info.classList.remove('hidden');
        btn.textContent = "Edit Profile";
      } else {
        form.classList.remove('hidden');
        info.classList.add('hidden');
        btn.textContent = "Cancel Edit";
      }
    }

    function submitProfilePic(event) {
      event.preventDefault();

      const imageData = document.getElementById('editImage').files[0];

      const formData = new FormData();
      
      if (imageData) {
        formData.append('imageData', imageData);
      }

      handleProfilePicData(formData);

      showToast('Profile updated successfully!', 'green');
      toggleEdit();
    }

    async function handleProfilePicData(formData) {
      
      let empId = userData.empId;

      try {
        
        const response = await fetch(`http://localhost:8080/employee/updateMyProfilePic/${empId}`,{
          method:"PUT",
          headers:{
            "Authorization":`Bearer ${token}`
          },
          body: formData
        });

        if(!response.ok)
        {
          showToast("Failed to update user data","red");
          return;
        }

        const updateUserData = await response.json();

        const imageBase64 = updateUserData.imageData;
        const imageType = updateUserData.imageType;
        const imageUrl = `data:${imageType};base64,${imageBase64}`;

        // Update the image element
        const imgElement = document.getElementById('profileImage');
        imgElement.src = imageUrl;
      } catch (error) {
        console.log(error.message);
      }
    }

    //Attendance section

    let attendanceData = {};
    let overAllAttendance = [];
    let last7DaysAttendance = [];
    let calendar;
    const time = getCurrentTime();

    async function fetchAttendanceData()
    {
      let empId = userData.empId;
      try {
        
        const response = await fetch(`http://localhost:8080/employee/getMyAttendanceDetails/${empId}`,{
          headers: { "Authorization": `Bearer ${token}`}
        });

        if(!response.ok)
        {
          throw new Error("Failed to fetch attendance data");
        }

        const data = await response.json();

        ({overAllAttendance,last7DaysAttendance,...attendanceData}=data)
    
        renderLast7DaysAttendance();
        renderInsights();
        renderCalender();
        loadAttendanceStatus();

      } catch (error) {
        showToast(error.message,"red");
      }
    }


    function getCurrentTime() {
      const now = new Date();
      const hour = now.getHours();
      const minutes = now.getMinutes();
      return hour + minutes / 60;
    }

    function isPresentTime() {
      const time = getCurrentTime();
      return time >= 8 && time <= 9.5; // 8:00 AM to 9:30 AM
    }

    function isHalfDayTime() {
      const time = getCurrentTime();
      return time >= 12.5 && time <= 13.5; // 12:30 PM to 1:30 PM
    }

    function loadAttendanceStatus() {

      const status = attendanceData.attendanceStatus;

      let text = document.getElementById("attendanceStatusText");
      
      if (status) {
        text.innerHTML = `✅ You marked yourself <strong>${status}</strong> today.`;
        disableAttendanceButton();
      } else {
        if (time > 9.5 && time < 12.5) {
          text.innerHTML = `❌ You missed attendance window. Marked as <strong>Absent</strong>.`;
          disableAttendanceButton();
        } else if (time > 13.5) {
          text.innerHTML = `❌ You did not mark attendance today. Marked as <strong>Absent</strong>.`;
          disableAttendanceButton();
        } else {
          text.innerHTML = `🕒 You can mark your attendance now if within allowed time.`;
        }
      }
    }

    function attendanceBtn() {

      if (isPresentTime()) {
        submitAttendance();
        document.getElementById("attendanceStatusText").innerHTML =
          `✅ You marked yourself as <strong>Present</strong>.`;
      } 
      else if (isHalfDayTime()) {
        submitAttendance();
        document.getElementById("attendanceStatusText").innerHTML =
          `☀️ You marked yourself as <strong>Half Day</strong>.`;
      } 
      else {
        document.getElementById("attendanceStatusText").innerHTML =
          `❌ Invalid time. Marked as <strong>Absent</strong>.`;
      }

      disableAttendanceButton();
    }

    function disableAttendanceButton() {
      document.getElementById("presentBtn").disabled = true;
    }


    async function submitAttendance()
    {
      const empId = userData.empId;

      const attendanceRequest = {
        empId: empId,
        date : convertToDateToDDMMYYYY(new Date().toISOString().split("T")[0]),
        time : formatTime(new Date()),
        month : new Date().getMonth()+1,
        year : new Date().getFullYear()
      };

      try {

        const response = await fetch("http://localhost:8080/employee/takeAttendance",{
          method: "POST",
          headers: { 
            "Content-Type":"application/json",
            "Authorization": `Bearer ${token}` 
           },
          body: JSON.stringify(attendanceRequest)
        });

        if(!response.ok)
        {
          const message = await response.text();
          throw new Error(message);
        }

        const message = await response.text();
        showToast(message,"green");
        
      } catch (error) {
        showToast(error.message,"red");
      }
    }

    function renderLast7DaysAttendance()
    {
      const status = {
        'PRESENT': "Present",
        'ABSENT' : "Absent",
        'HALF_DAY' : "Half day",
        'HOLIDAY' : "Holiday"
      }

      const statusColors = {
        'PRESENT': 'bg-green-100 text-green-700',
        'ABSENT': 'bg-red-100 text-red-600',
        'HALF_DAY': 'bg-yellow-100 text-yellow-700',
        'HOLIDAY': 'bg-gray-100 text-gray-700'
      };

      const container = document.getElementById('last7DaysContainer');
      last7DaysAttendance.forEach(day => {
        const card = document.createElement('div');
        card.className = 'flex items-center justify-between bg-white border rounded-lg p-3 shadow-sm';

        card.innerHTML = `
        <p class="font-medium">${day.date}</p>
        <span class="px-3 py-1 rounded-full text-sm ${statusColors[day.attendanceStatus]}">${status[day.attendanceStatus]}</span>
      `;
        container.appendChild(card);
      });
    }

    function renderCalender()
    {
      const calendarEl = document.getElementById('attendanceCalendar');

      const events = overAllAttendance.map(record => {
      let color;
      let title;
      switch (record.status) {
        case "PRESENT":
          title="Present"; 
          color = "#4ade80"; 
          break;
        case "ABSENT":
          title="Absent";
          color = "#f87171";
          break;
        case "HALF_DAY":
          title="Half day";
          color = "#facc15";
          break;
        case "HOLIDAY":
          title="Holiday";
          color = "#ceced2ff";
          break;
        default:
          color = "#d1d5db";
      }
      return {
        title: title,
        start: convertToDateInputFormat(record.date),
        color: color
      }});

      calendar = new FullCalendar.Calendar(calendarEl, {
        initialView: 'dayGridMonth',
        height: '100%',
        aspectRatio: 1,
        expandRows: true,
        headerToolbar: {
          left: 'prev,next today',
          center: 'title',
          right: ''
        },
        events: events,
        dayMaxEventRows: true,
        eventDisplay: 'block'
      });
  }

    function renderInsights()
    {

      let last7Days = [...last7DaysAttendance];
      
      let presentCount = last7Days.filter(days => days.attendanceStatus==="PRESENT").length;
      
      const rate = attendanceData.monthlyAttendancePercentage;

      document.getElementById("thisWeek").textContent=`${presentCount}/7`;
      document.getElementById("thisMonth").textContent=`${attendanceData.totalPresentInCurrentMonth} / ${attendanceData.totalDaysInCurrentMonth}`;
      document.getElementById("totalWorkingDays").textContent=`${attendanceData.totalWorkingDays}`;
      document.getElementById("leaveTaken").textContent=`${attendanceData.leaveTaken}`;

      document.getElementById("totalAttendancePercentage").textContent=`${attendanceData.totalAttendancePercentage}%`;
      document.getElementById("monthlyAttendancePercentage").textContent=`${attendanceData.monthlyAttendancePercentage}%`;
      document.getElementById("insight3LeaveTaken").textContent=`${attendanceData.leaveTaken} days `;
      

      document.getElementById('attendanceRate').textContent = `${rate}%`;

      if (rate < 75) {
        document.getElementById('attendanceWarning').classList.remove('hidden');
      }
    }


    // salary section
    let salaryData = {};
    let last6MonthSalaryList=[];

    function populateSalaryData()
    {
      document.getElementById("nextPaymentDate").textContent=`${convertToDateToDDMMYYYY(salaryData.nextSalaryDate)}` || 'N/A';

      document.getElementById("totalSalary").innerHTML = `<strong>Total:</strong> ₹${salaryData.totalSalary || 'N/A'}`;
      document.getElementById("basicPay").innerHTML = `<strong>Basic:</strong> ₹${salaryData.basicPay || 'N/A'}`;
      document.getElementById("HRA").innerHTML = `<strong>HRA:</strong> ₹${salaryData.hra || 'N/A'}`;
      document.getElementById("allowances").innerHTML = `<strong>Allowances:</strong> ₹${salaryData.allowances || 'N/A'}`;
      document.getElementById("deductions").innerHTML = `<strong>Deductions:</strong> ₹${salaryData.deductions || 'N/A'}`;

      document.getElementById("netSalary").innerHTML = `<strong>Net This Year:</strong> ₹${salaryData.netSalary || 'N/A'}`;
      document.getElementById("monthlyAvg").innerHTML = `<strong>Monthly Avg:</strong> ₹${salaryData.avgMonthlySalary || 'N/A'}`;
      document.getElementById("tax").innerHTML = `<strong>Tax Deducted YTD:</strong> ₹${salaryData.tax || 'N/A'}`;
      document.getElementById("last6MonthAvg").innerHTML = `<strong>Last Six Month Avg:</strong> ₹${salaryData.last6MonthAvgSalary || 'N/A'}`;
      
    }

    async function fetchSalaryData()
    {
      const emp_id = userData.empId;

      try {
        const response = await fetch(`http://localhost:8080/employee/getMySalaryDetails/${emp_id}`,{
          method:"GET",
          headers:{"Authorization":`Bearer ${token}`}
        });

        if(!response.ok)
        {
          showToast("Failed to fetch salary data","red");
        }

        const data = await response.json();
        ({last6MonthSalaryList,...salaryData}=data)
 
        populateSalaryData();

      } catch (error) {
        console.error(error.message);
      }
    }

    //LEAVE SECTION

    let leaveData = {};
    let leaveRequests=[];
    let leavePieChart={};
    let leaveChartInstance;

    
    function populateLeaveHistory()
    {

        document.getElementById("totalLeave").innerText=leaveData.totalLeave;
        document.getElementById("remainingLeave").innerText=leaveData.remainingLeave;
        document.getElementById("mostTakenLeave").innerText=leaveData.mostTakenLeave;
        document.getElementById("longestLeave").innerText=leaveData.longestLeave;

        const leaveHistory = document.getElementById('leaveHistory');

        leaveHistory.innerHTML= leaveRequests.map(leaveReq => `
        <li id="leaveHistory" class="flex justify-between items-center bg-gray-50 p-3 rounded">
        <div class="grow">
            <p class="font-medium">${leaveReq.leaveType} : ${convertToDateToDDMMYYYY(leaveReq.startDate)} - 
            ${convertToDateToDDMMYYYY(leaveReq.endDate)}</p>
            <p class="text-sm text-gray-500">Reason: ${leaveReq.reason}</p>
        </div>
        <div>
        <span class="mr-10 text-sm ${leaveReq.status === "APPROVED" ? "bg-green-100 text-green-700" : leaveReq.status === "PENDING" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"} px-3 py-1 rounded-full">
        ${leaveReq.status}
        <span/>
        </div>
        ${ leaveReq.status==='PENDING'? `
        <button onClick="deleteMyLeave(${leaveReq.id})" class="text-red-500 hover:underline text-sm">Cancel</button>` : ""
        }
        </li>
        `).join("");   
    }

    document.getElementById('leaveForm')?.addEventListener('submit', e => {
        e.preventDefault();

        const form = e.target; 
        const formData = new FormData(form);

        // Get individual values
        const startDate = formData.get("startDate");
        const endDate = formData.get("endDate");
        let leaveReason = formData.get("reason");
        const leaveType = formData.get("leaveType");

        let start = new Date(startDate);
        let end = new Date(endDate);

        if (start>end) {
        return;
        }

        const diff = Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;

        if(diff>7){ 
            durationInfo.textContent="Cannot apply leave more than 7 days. Kindly contact HR for more details!";
            durationInfo.classList.add("text-red-500");
            return;
        }

        leaveReason = leaveReason.replaceAll(/[^A-Za-z\s]/g,"");

        if(leaveReason.length<10)
        {
          const reasonError = document.getElementById("reasonError");
          reasonError.textContent="Reason must be atleast 10 character!";
          reasonError.classList.add("text-red-500");
          return;
        }

      let leaveRequest = {
        empId : userData.empId,
        startDate : convertToDateToDDMMYYYY(startDate),
        endDate : convertToDateToDDMMYYYY(endDate),
        leaveReason,
        leaveType
      }

      applyLeave(leaveRequest);
      
      form.reset();
      document.getElementById("leaveModal").classList.add("hidden");
    });


    //fetch leave data
    async function fetchLeaveHistoryData()
    {
      
       const empId = userData.empId;

      try {
        
        const response = await fetch(`http://localhost:8080/employee/getMyLeaveHistory/${empId}`,{
          headers: {"Authorization":`Bearer ${token}`}
        });

        if(!response.ok)
        {
          showToast("Failed to fetch Leave data","red");
          return;
        }

        const data = await response.json();

        ({leaveRequests,...leaveData} = data)

        leavePieChart=leaveData.leavePieChart;
  
        renderLeavePieChart();
        populateLeaveHistory();


      } catch (error) {
        console.error(error.message);
      }
    }

    async function applyLeave(leaveRequest)
    {

      try {
        
        const response = await fetch("http://localhost:8080/employee/applyLeave",{

          method: "POST",
          headers: {
            "Content-Type":"application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify(leaveRequest)
        });

        const message = await response.text();

        if(!response.ok)
        {
          showToast(message,"red");
          return;
        }

        showToast('Leave request submitted!', 'green');
        fetchLeaveHistoryData();
      } catch (error) {
        console.error(error.message);
      }
    }

    async function deleteMyLeave(leave_id)
    {

      const [...oldRequests] = leaveRequests;
      
      leaveRequests = leaveRequests.filter((leaveReq)=> leaveReq.id!==leave_id);
      populateLeaveHistory();

      try {
        
        const response = await fetch(`http://localhost:8080/employee/deleteMyLeave/${leave_id}`,
        {
          method: "DELETE",
          headers: {"Authorization": `Bearer ${token}`}
        });

        if(!response.ok)
        {
          throw new Error("Failed to delete");
        }

        const message = await response.text();

        showToast(message,"green");

      } catch (error) {

        leaveRequests = oldRequests;
        populateLeaveHistory();
        showToast("Failed to delete leave request","red");
      }

    }

    // Modal Open/Close
    document.getElementById("openLeaveModal").addEventListener("click", () => {
      document.getElementById("leaveModal").classList.remove("hidden");
    });
    document.getElementById("closeLeaveModal").addEventListener("click", () => {
      document.getElementById("leaveModal").classList.add("hidden");
    });

    // Real-time Validation and Duration
    const start = document.getElementById("leaveStart");
    const end = document.getElementById("leaveEnd");
    const durationInfo = document.getElementById("durationInfo");
    const form = document.getElementById("leaveForm");

    function calculateDays() {
      if (start.value && end.value) {
        const s = new Date(start.value);
        const e = new Date(end.value);
        if (e < s) {
          durationInfo.textContent = "⚠️ End date cannot be before start date, Kindly change dates.";
          durationInfo.classList.add("text-red-500");
        } else {
          const diff = Math.floor((e - s) / (1000 * 60 * 60 * 24)) + 1;
          durationInfo.textContent = `📆 Total Days: ${diff}`;
          durationInfo.classList.remove("text-red-500");  
        }
      } else {
        durationInfo.textContent = "";
        durationInfo.classList.remove("text-red-500");
      }
    }

    start.addEventListener("change", calculateDays);
    end.addEventListener("change", calculateDays);

    form.addEventListener("reset", () => {
      durationInfo.textContent = "";
      durationInfo.classList.remove("text-red-500");
    });


  function renderLeavePieChart()
  {
    const ctxs = document.getElementById("leavePieChart").getContext("2d");

    if (leaveChartInstance) {
    leaveChartInstance.destroy();
    }

    leaveChartInstance = new Chart(ctxs, {
      type: "pie",
      data: {
        labels: ["Casual", "Sick", "Paid", "WFH"],
        datasets: [{
          data: [leavePieChart.Casual, leavePieChart.Sick, leavePieChart.Paid, leavePieChart.WFH],
          backgroundColor: ["#2650e9ff", "#d31c1cff", "#24e04dff", "#f9ca0cff"]
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom"
          }
        }
      }
    });
  }

    //change password section

    function validatePassword(password) {
      const minLength = 8;

      const hasUpper = /[A-Z]/.test(password);
      const hasLower = /[a-z]/.test(password);
      const hasNumber = /\d/.test(password);
      const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);

      if (password.length < minLength) {
        return "Password must be at least 8 characters long";
      }
      if (!hasUpper) {
        return "Password must contain at least one uppercase letter";
      }
      if (!hasLower) {
        return "Password must contain at least one lowercase letter";
      }
      if (!hasNumber) {
        return "Password must contain at least one number";
      }
      if (!hasSpecial) {
        return "Password must contain at least one special character";
      }

      return "";
    }

    function handlePasswordChange()
    {
    const form = document.getElementById('passwordForm');
      if (!form) return;

      form.addEventListener('submit', async e => {
        e.preventDefault();

    const currPass = document.getElementById('editCurrentPassword').value;
    const newPassword = document.getElementById('editNewPassword').value;
    const confirmPassword = document.getElementById('editConfirmPassword').value;
    const errorDiv = document.getElementById("passwordError");

      const error = validatePassword(newPassword);
      if (error) {
        errorDiv.textContent = error;
        errorDiv.style.color = "red";
        return;
      }

      if (newPassword !== confirmPassword) {
        errorDiv.textContent = "Passwords do not match";
        errorDiv.style.color = "red";
        return;
      }
  
    await changePassword(currPass,newPassword);

    document.getElementById('editCurrentPassword').value="";
    document.getElementById('editNewPassword').value="";
    document.getElementById('editConfirmPassword').value="";

    });
  }

    async function changePassword(currPassword,newPassword) {

      try {
        
        const passwordReqDTO = {
          empId: userData.empId,
          currentPassword: currPassword,
          newPassword
        }

        const response = await fetch(`http://localhost:8080/employee/changeMyPassword`,{
          method:"PUT",
          headers:{
            "Content-Type":"application/json",
            "Authorization":`Bearer ${token}`
          },
          body: JSON.stringify(passwordReqDTO)
        });

        if(!response.ok)
        {
          showToast("Failed to change password!","red");
          return;
        }

        showToast("Password changed successfully!","green");

      } catch (error) {
        console.error(error.message);
      }
      
    }


    //news section

    let notifications = [];

    let currentPage = 1;
    const perPage = 10;

    function formatTimeAgo(dateStr) {
      
      const [day,month,year] = dateStr.split("-").map(Number);
      const date = new Date(year,month-1,day);
      const now = new Date();
      
      const diff = Math.floor((now - date) / 1000);
      if (diff < 60) return `${diff}s ago`;
      if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
      if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
      return `${Math.floor(diff / 86400)}d ago`;
    }


    async function fetchNews()
    {

      try {
          let empId = userData.empId;
            const response = await fetch(`http://localhost:8080/employee/getNews/${empId}`,{
            method: "GET",
            headers: {"Authorization":`Bearer ${token}`}
          });

          if (!response.ok) {
            showToast("Failed to fetch news records!", "red");
          }

          const data = await response.json();
          
          notifications = data;
          
          renderFeed();
        } 
        catch (error) {
          console.error("Error fetching news:", error.message);
        }
    }

    async function markNewsAsRead(empId,newsId)
    {

      let newsReq = {
        empId: empId,
        newsId: newsId
      };

      try {
        
        const response  = await fetch(`http://localhost:8080/employee/markNewsAsRead`,{
          method: "PUT",
          headers: { 
            "Content-Type":"application/json",
            "Authorization":`Bearer ${token}`
           },
           body: JSON.stringify(newsReq)
        });

        if(!response.ok)
        {
          showToast("Failed to mark news as read!","red");
          return;
        }
      } catch (error) {
        console.error(error.message);
      }
    }

    async function markAllNewsAsRead()
    {
      const empId = userData.empId;
      
      try {
        
        const response = await fetch(`http://localhost:8080/markAllNewsAsRead/${empId}`,{
          method:"PUT",
          headers:{"Authorization":`Bearer ${token}`}
        });

        if(!response.ok)
        {
          showToast("Failed to mark all news as read","red");
          return;
        }

      } catch (error) {
        console.error(error.message);
      }
    }

    function renderFeed() {
      const feed = document.getElementById("newsFeed");
      const unreadCount = document.getElementById("unreadCount");
      const pageInfo = document.getElementById("pageInfo");
      const start = (currentPage - 1) * perPage;
      const end = start + perPage;

      feed.innerHTML = "";
      const currentItems = notifications.slice(start, end);

      currentItems.forEach((note, index) => {
        const colorMap = {
          IT: "bg-blue-50 border-blue-100 text-blue-800",
          HR: "bg-green-50 border-green-100 text-green-800",
          FINANCE: "bg-yellow-50 border-yellow-100 text-yellow-800",
          SALES: "bg-red-50 border-red-100 text-red-800",
          MARKETING: "bg-gray-50 border-gray-100 text-gray-800",
          ADMINISTRATION: "bg-pink-50 border-pink-100 text-pink-800",
          PRODUCTION: "bg-orange-50 border-orange-100 text-orange-800",
          CUSTOMER_SERVICE: "bg-amber-50 border-amber-100 text-amber-800",
          RESEARCH_DEVELOPMENT: "bg-lime-50 border-lime-100 text-lime-800",
          PROCUREMENT: "bg-emerald-50 border-emerald-100 text-emerald-800"
        };

        const div = document.createElement("div");
        div.className = `border rounded-lg p-4 cursor-pointer transition hover:bg-opacity-90 ${colorMap[note.newsTag]}`;

        div.innerHTML = `
      <div class="flex justify-between items-center mb-1">
      <div class="flex items-center gap-2">
        <p class="font-medium">${note.newsTitle}</p>
        ${!note.read ? '<span class="w-2 h-2 rounded-full bg-red-500 inline-block"></span>' : ''}
      </div>
      <span class="text-xs text-gray-500">${formatTimeAgo(note.newsDate)}</span>
    </div>
    <p class="text-sm">${note.newsContent}</p>
  `;

        // Click to mark as read
        div.addEventListener("click", () => {
          const globalIndex = start + index;
          if (!notifications[globalIndex].read) {

            notifications[globalIndex].loading = true;
            renderFeed();

            markNewsAsRead(userData.empId,notifications[globalIndex].newsId)
            .then(() => {
              notifications[globalIndex].read = true;
            })
            .catch(() => {
              showToast("Failed to update read status", "red");
            })
            .finally(() => {
              notifications[globalIndex].loading = false;
              renderFeed();
              updateSidebarUnread();
            });
          }
        });

        feed.appendChild(div);
      });

      const totalPages = Math.ceil(notifications.length / perPage);
      pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;

      document.getElementById("prevBtn").disabled = currentPage === 1;
      document.getElementById("nextBtn").disabled = currentPage === totalPages;

      const unread = notifications.filter(n => !n.read).length;
      unreadCount.textContent = unread;
      unreadCount.classList.toggle("hidden", unread === 0);
    }

     function markAllRead() {
      notifications.forEach(n => n.read = true);
      markAllNewsAsRead();
      renderFeed();
      updateSidebarUnread();
    }


    function changePage(dir) {
      currentPage += dir;
      renderFeed();
    }

    document.addEventListener("DOMContentLoaded", renderFeed);

    function updateSidebarUnread() {
      const count = notifications.filter(n => !n.read).length;
      const badge = document.getElementById('sidebarUnread');
      badge.textContent = count;
      badge.classList.toggle("hidden", count === 0);
    }

    setInterval(updateSidebarUnread, 30000); // optional auto-refresh
    document.addEventListener("DOMContentLoaded", updateSidebarUnread);


    function logout() {
      localStorage.removeItem("Token");
      localStorage.removeItem("Role");
      localStorage.removeItem("Email");
      showToast('You have been logged out.', 'red');
      window.location.href="index.html";
    }